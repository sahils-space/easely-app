import nodemailer from "nodemailer";
import { appConfig, formatPrice } from "@/config/appConfig";
import { Order, PayoutLedgerEntry, ProductVariant } from "@/types/store";
import { sendPushNotification } from "@/lib/webPush";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: "resend" | "smtp" | "dry_run";
  error?: string;
}

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch(
  url: string,
  serviceKey: string,
  path: string,
  init?: RequestInit
) {
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export function getOwnerNotificationEmail(): string {
  return (
    process.env.OWNER_EMAIL ||
    process.env.ADMIN_EMAIL ||
    appConfig.supportEmail
  ).trim();
}

export function getEmailProviderStatus() {
  return {
    resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    smtpUserConfigured: Boolean(process.env.SMTP_USER?.trim()),
    smtpPassConfigured: Boolean(process.env.SMTP_PASS?.trim()),
    smtpHost: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
    smtpPort: Number(process.env.SMTP_PORT || 465),
    ownerEmailConfigured: Boolean(
      process.env.OWNER_EMAIL?.trim() || process.env.ADMIN_EMAIL?.trim()
    ),
  };
}

export async function sendEmailMessage(mail: EmailPayload): Promise<EmailSendResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddr =
    process.env.EMAIL_FROM?.trim() ||
    `${appConfig.appName} <${process.env.SMTP_USER?.trim() || "no-reply@easely.store"}>`;

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [mail.to],
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error("[ORDER_EMAIL_ERROR][RESEND]", {
          to: mail.to,
          subject: mail.subject,
          status: res.status,
          error: errText,
        });
        return { sent: false, provider: "resend", error: errText };
      }
      console.info("[ORDER_EMAIL_SENT][RESEND]", { to: mail.to, subject: mail.subject });
      return { sent: true, provider: "resend" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[ORDER_EMAIL_ERROR][RESEND_EXCEPTION]", {
        to: mail.to,
        subject: mail.subject,
        error: msg,
      });
      return { sent: false, provider: "resend", error: msg };
    }
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: fromAddr,
        to: mail.to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });
      console.info("[ORDER_EMAIL_SENT][SMTP]", { to: mail.to, subject: mail.subject });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[ORDER_EMAIL_ERROR][SMTP]", {
        to: mail.to,
        subject: mail.subject,
        error: msg,
      });
      return { sent: false, provider: "smtp", error: msg };
    }
  }

  console.error("[ORDER_EMAIL_ERROR][NOT_CONFIGURED]", {
    to: mail.to,
    subject: mail.subject,
    reason: "Neither RESEND_API_KEY nor SMTP_USER/SMTP_PASS is configured.",
  });
  return {
    sent: false,
    provider: "dry_run",
    error: "Email provider not configured on server (SMTP_USER/SMTP_PASS or RESEND_API_KEY missing).",
  };
}

export async function adjustProductStockServer(
  url: string,
  serviceKey: string,
  items: Array<{ productId: string; variantId: string; quantity: number }>,
  direction: -1 | 1
): Promise<{ ok: boolean; error?: string }> {
  const productIds = Array.from(new Set(items.map((i) => i.productId)));
  if (productIds.length === 0) return { ok: true };

  const inFilter = productIds.map((id) => `"${id.replace(/"/g, "")}"`).join(",");
  const prodRes = await sbFetch(
    url,
    serviceKey,
    `products?id=in.(${encodeURIComponent(inFilter)})&select=id,title,variants`
  );
  if (!prodRes.ok) {
    return { ok: false, error: "Could not verify product stock." };
  }

  const dbProducts = (await prodRes.json()) as Array<{
    id: string;
    title: string;
    variants: ProductVariant[];
  }>;

  for (const prod of dbProducts) {
    const orderItems = items.filter((i) => i.productId === prod.id);
    const nextVariants = (prod.variants ?? []).map((v) => {
      const matched = orderItems.find((i) => i.variantId === v.id);
      if (!matched) return v;
      if (direction === -1 && v.stock < matched.quantity) {
        return { ...v, _insufficient: true };
      }
      return {
        ...v,
        stock: Math.max(0, v.stock + direction * matched.quantity),
      };
    });

    if (nextVariants.some((v) => (v as { _insufficient?: boolean })._insufficient)) {
      return {
        ok: false,
        error: `"${prod.title}" does not have enough stock remaining.`,
      };
    }

    await sbFetch(
      url,
      serviceKey,
      `products?id=eq.${encodeURIComponent(prod.id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ variants: nextVariants }),
      }
    );
  }

  return { ok: true };
}

export async function sendOrderConfirmationEmails(params: {
  orders: Array<{
    id: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    total: number;
    paymentMethod: string;
    paymentStatus: string;
    address: {
      houseFlat?: string;
      streetArea?: string;
      town?: string;
      district?: string;
      pincode?: string;
    };
    items: Array<{
      sellerId: string;
      title: string;
      variantLabel: string;
      quantity: number;
      price: number;
    }>;
  }>;
  payouts?: Array<{
    sellerId: string;
    sellerName: string;
    grossAmount: number;
    commissionPct: number;
    platformCommission: number;
    deliveryFee: number;
    netSellerPayout: number;
  }>;
  sellerContacts?: Array<{
    sellerId: string;
    storeName: string;
    notificationEmail: string;
  }>;
}): Promise<{
  ok: boolean;
  results: Array<{ recipient: string; role: "seller" | "owner" | "customer"; provider: string; sent: boolean; error?: string }>;
}> {
  const results: Array<{
    recipient: string;
    role: "seller" | "owner" | "customer";
    provider: string;
    sent: boolean;
    error?: string;
  }> = [];

  const primary = params.orders[0];
  if (!primary) return { ok: false, results };

  const allItems = params.orders.flatMap((o) => o.items ?? []);
  const combinedTotal = params.orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const addrLine = [
    primary.address?.houseFlat,
    primary.address?.streetArea,
    primary.address?.town,
    primary.address?.district,
    primary.address?.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  // Look up authoritative seller emails & payouts from Supabase if not passed
  let resolvedContacts = params.sellerContacts ?? [];
  let resolvedPayouts = params.payouts ?? [];
  const env = getSupabaseEnv();

  if (env) {
    const sellerIds = Array.from(new Set(allItems.map((i) => i.sellerId).filter(Boolean)));
    if (resolvedContacts.length === 0 && sellerIds.length > 0) {
      const idFilter = sellerIds.map((id) => `"${id.replace(/"/g, "")}"`).join(",");
      const sRes = await sbFetch(
        env.url,
        env.serviceKey,
        `sellers?id=in.(${encodeURIComponent(idFilter)})&select=id,store_name,email,order_notification_email`
      ).catch(() => null);
      if (sRes && sRes.ok) {
        const sRows = (await sRes.json()) as Array<{
          id: string;
          store_name?: string;
          email?: string;
          order_notification_email?: string;
        }>;
        resolvedContacts = sRows.map((s) => ({
          sellerId: s.id,
          storeName: s.store_name || "Marketplace Seller",
          notificationEmail: (s.order_notification_email || s.email || "").trim(),
        }));
      }
    }

    if (resolvedPayouts.length === 0) {
      const orderIds = params.orders.map((o) => o.id);
      const oFilter = orderIds.map((id) => `"${id.replace(/"/g, "")}"`).join(",");
      const pRes = await sbFetch(
        env.url,
        env.serviceKey,
        `payout_ledger?order_id=in.(${encodeURIComponent(oFilter)})&select=*`
      ).catch(() => null);
      if (pRes && pRes.ok) {
        const pRows = (await pRes.json()) as Array<Record<string, unknown>>;
        resolvedPayouts = pRows.map((p) => ({
          sellerId: String(p.seller_id ?? ""),
          sellerName: String(p.seller_name ?? "Marketplace Seller"),
          grossAmount: Number(p.gross_amount ?? 0),
          commissionPct: Number(p.commission_pct ?? 0),
          platformCommission: Number(p.platform_commission ?? 0),
          deliveryFee: Number(p.delivery_fee ?? 0),
          netSellerPayout: Number(p.net_seller_payout ?? 0),
        }));
      }
    }
  }

  // 1. Notify each Seller
  const sellerIdsToNotify = Array.from(
    new Set([
      ...resolvedPayouts.map((p) => p.sellerId),
      ...resolvedContacts.map((c) => c.sellerId),
    ].filter(Boolean))
  );

  const renderLedgerBox = (p: {
    grossAmount: number;
    commissionPct: number;
    platformCommission: number;
    deliveryFee: number;
    netSellerPayout: number;
  }) => `
    <div style="margin-top:16px;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px;background:#F9FAFB;font-family:Arial,sans-serif;">
      <p style="margin:0 0 10px;font-size:13px;font-weight:800;color:#111827;text-transform:uppercase;letter-spacing:0.4px;">
        Payment &amp; Payout Ledger
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:5px 0;color:#374151;">Gross Order Amount</td>
          <td style="padding:5px 0;text-align:right;font-weight:800;color:#111827;">${formatPrice(p.grossAmount)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#374151;">Shipping Deduction</td>
          <td style="padding:5px 0;text-align:right;font-weight:800;color:#D97706;">−${formatPrice(p.deliveryFee)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#374151;">Easely Commission (${p.commissionPct}%)</td>
          <td style="padding:5px 0;text-align:right;font-weight:800;color:#1D4ED8;">−${formatPrice(p.platformCommission)}</td>
        </tr>
        <tr>
          <td colspan="2" style="border-top:1px dashed #D1D5DB;padding-top:8px;"></td>
        </tr>
        <tr>
          <td style="padding:6px 8px;background:#ECFDF5;border-radius:8px 0 0 8px;font-weight:800;color:#065F46;font-size:15px;">
            Net Amount Seller Gets
          </td>
          <td style="padding:6px 8px;background:#ECFDF5;border-radius:0 8px 8px 0;text-align:right;font-weight:900;color:#047857;font-size:16px;">
            ${formatPrice(p.netSellerPayout)}
          </td>
        </tr>
      </table>
    </div>
  `;

  for (const sellerId of sellerIdsToNotify) {
    const contact = resolvedContacts.find((c) => c.sellerId === sellerId);
    const sellerEmail = contact?.notificationEmail?.trim();
    if (!sellerEmail) continue;

    const p = resolvedPayouts.find((x) => x.sellerId === sellerId);
    const storeName = p?.sellerName || contact?.storeName || "Seller";
    const sellerItems = allItems.filter((i) => i.sellerId === sellerId);
    const itemsText = sellerItems
      .map(
        (i) =>
          `- ${i.title} (${i.variantLabel}) x ${i.quantity} = ${formatPrice(i.price * i.quantity)}`
      )
      .join("\n");

    const subject = `[${appConfig.appName}] New Order ${primary.id} (${primary.paymentStatus}) — Pack & Dispatch`;
    const text = [
      `Hello ${storeName},`,
      `You have a new order ${primary.id} (${primary.paymentMethod} • ${primary.paymentStatus}).`,
      `Items:\n${itemsText}`,
      `Customer: ${primary.customerName} (${primary.customerPhone})`,
      `Deliver To: ${addrLine}`,
      p
        ? `PAYMENT LEDGER:\nGross Amount: ${formatPrice(p.grossAmount)}\nShipping Deduction: -${formatPrice(p.deliveryFee)}\nEasely Commission (${p.commissionPct}%): -${formatPrice(p.platformCommission)}\nNet Amount Seller Gets: ${formatPrice(p.netSellerPayout)}`
        : `Order Total: ${formatPrice(combinedTotal)}`,
    ].join("\n\n");

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;color:#111827;">
        <h2 style="margin:0 0 8px;color:#00796B;">New Order Received: ${primary.id}</h2>
        <p style="margin:0 0 12px;font-size:14px;">
          <strong>Store:</strong> ${storeName} &nbsp;•&nbsp;
          <strong>Payment:</strong> <span style="font-weight:800;color:#047857;">${primary.paymentMethod} (${primary.paymentStatus})</span>
        </p>
        <p style="margin:0 0 12px;font-size:14px;"><strong>Items:</strong><br/>${itemsText.replace(/\n/g, "<br/>")}</p>
        <p style="margin:0 0 12px;font-size:14px;">
          <strong>Customer:</strong> ${primary.customerName} (${primary.customerPhone})<br/>
          <strong>Deliver To:</strong> ${addrLine}
        </p>
        ${p ? renderLedgerBox(p) : ""}
        <p style="color:#6B7280;font-size:12px;margin-top:16px;">${appConfig.appName} — ${appConfig.tagline}</p>
      </div>
    `;

    const res = await sendEmailMessage({ to: sellerEmail, subject, html, text });
    results.push({
      recipient: sellerEmail,
      role: "seller",
      provider: res.provider,
      sent: res.sent,
      error: res.error,
    });
  }

  // 2. Notify Platform Owner (env var only — never exposed to client)
  const ownerEmail = getOwnerNotificationEmail();
  const sellerSummary = resolvedPayouts
    .map(
      (p) =>
        `${p.sellerName}: Gross ${formatPrice(p.grossAmount)}, Shipping -${formatPrice(p.deliveryFee)}, Easely Commission (${p.commissionPct}%) -${formatPrice(p.platformCommission)}, Net Seller Gets ${formatPrice(p.netSellerPayout)}`
    )
    .join("\n");

  const ownerLedgerBlocks = resolvedPayouts.length
    ? resolvedPayouts
        .map(
          (p) => `
            <p style="margin:14px 0 4px;font-size:13px;font-weight:800;color:#111827;">Seller: ${p.sellerName}</p>
            ${renderLedgerBox(p)}
          `
        )
        .join("")
    : "";

  const ownerSubject = `[${appConfig.appName}] New Order Alert: ${primary.id} (${formatPrice(combinedTotal)} • ${primary.paymentStatus})`;
  const ownerText = [
    `New Order ${primary.id} via ${primary.paymentMethod} (${primary.paymentStatus})`,
    `Customer: ${primary.customerName} (${primary.customerPhone})`,
    `Address: ${addrLine}`,
    `Order Total: ${formatPrice(combinedTotal)}`,
    `Payment & Payout Ledger:\n${sellerSummary || "Storefront items"}`,
  ].join("\n\n");
  const ownerHtml = `
    <div style="font-family:Arial,sans-serif;max-width:560px;color:#111827;">
      <h2 style="margin:0 0 8px;color:#00796B;">New Platform Order: ${primary.id}</h2>
      <p style="margin:0 0 12px;font-size:14px;">
        <strong>Order Total:</strong> <span style="font-weight:900;color:#111827;">${formatPrice(combinedTotal)}</span> &nbsp;•&nbsp;
        <strong>Payment:</strong> <span style="font-weight:800;color:#047857;">${primary.paymentMethod} (${primary.paymentStatus})</span>
      </p>
      <p style="margin:0 0 12px;font-size:14px;">
        <strong>Customer:</strong> ${primary.customerName} (${primary.customerPhone})<br/>
        <strong>Address:</strong> ${addrLine}
      </p>
      ${ownerLedgerBlocks}
      <p style="color:#6B7280;font-size:12px;margin-top:16px;">${appConfig.appName} — ${appConfig.tagline}</p>
    </div>
  `;
  const ownerRes = await sendEmailMessage({
    to: ownerEmail,
    subject: ownerSubject,
    html: ownerHtml,
    text: ownerText,
  });
  results.push({
    recipient: "OWNER_EMAIL",
    role: "owner",
    provider: ownerRes.provider,
    sent: ownerRes.sent,
    error: ownerRes.error,
  });

  // 3. Notify Customer if email is present
  const custEmail = primary.customerEmail?.trim();
  if (custEmail) {
    const itemsText = allItems
      .map(
        (i) =>
          `- ${i.title} (${i.variantLabel}) x ${i.quantity} = ${formatPrice(i.price * i.quantity)}`
      )
      .join("\n");
    const custSubject = `[${appConfig.appName}] Order Confirmed: ${primary.id}`;
    const custText = [
      `Hi ${primary.customerName},`,
      `Thank you for shopping with ${appConfig.appName}! Your order ${primary.id} has been received.`,
      `Payment: ${primary.paymentMethod} (${primary.paymentStatus})`,
      `Total: ${formatPrice(combinedTotal)}`,
      `Items:\n${itemsText}`,
      `Delivering to: ${addrLine}`,
      `Track your order at https://easely.store/orders/${primary.id}`,
      `${appConfig.appName} — ${appConfig.tagline}`,
    ].join("\n\n");
    const custHtml = `
      <h2>Order Confirmed: ${primary.id}</h2>
      <p>Hi ${primary.customerName}, thank you for shopping with <strong>${appConfig.appName}</strong>!</p>
      <p><strong>Total:</strong> ${formatPrice(combinedTotal)} • <strong>Payment:</strong> ${primary.paymentMethod} (${primary.paymentStatus})</p>
      <p><strong>Items:</strong><br/>${itemsText.replace(/\n/g, "<br/>")}</p>
      <p><strong>Delivering to:</strong> ${addrLine}</p>
      <p><a href="https://easely.store/orders/${primary.id}">Track Your Order →</a></p>
      <p style="color:#6B7280;font-size:12px;margin-top:16px;">${appConfig.appName} — ${appConfig.tagline}</p>
    `;
    const custRes = await sendEmailMessage({
      to: custEmail,
      subject: custSubject,
      html: custHtml,
      text: custText,
    });
    results.push({
      recipient: custEmail,
      role: "customer",
      provider: custRes.provider,
      sent: custRes.sent,
      error: custRes.error,
    });
  }

  return { ok: results.some((r) => r.sent), results };
}

export interface ServerPayoutRecord {
  id: string;
  orderId: string;
  sellerId: string;
  sellerName: string;
  grossAmount: number;
  commissionPct: number;
  platformCommission: number;
  deliveryFee: number;
  netSellerPayout: number;
  status: string;
  createdAt: string;
}

export async function ensurePayoutLedgerRecord(
  orderRow: Record<string, unknown>
): Promise<ServerPayoutRecord | null> {
  const env = getSupabaseEnv();
  if (!env) return null;

  const orderId = String(orderRow.id ?? "");
  if (!orderId) return null;

  // Check if a payout_ledger row already exists for this order
  const existingRes = await sbFetch(
    env.url,
    env.serviceKey,
    `payout_ledger?order_id=eq.${encodeURIComponent(orderId)}&select=*`
  ).catch(() => null);
  if (existingRes && existingRes.ok) {
    const existingRows = (await existingRes.json()) as Array<Record<string, unknown>>;
    if (existingRows[0]) {
      const p = existingRows[0];
      return {
        id: String(p.id),
        orderId: String(p.order_id),
        sellerId: String(p.seller_id),
        sellerName: String(p.seller_name ?? "Marketplace Seller"),
        grossAmount: Number(p.gross_amount ?? 0),
        commissionPct: Number(p.commission_pct ?? 0),
        platformCommission: Number(p.platform_commission ?? 0),
        deliveryFee: Number(p.delivery_fee ?? 0),
        netSellerPayout: Number(p.net_seller_payout ?? 0),
        status: String(p.status ?? "Pending"),
        createdAt: String(p.created_at ?? new Date().toISOString()),
      };
    }
  }

  // Fallback: create a fresh payout_ledger record directly on the server so no order ever lacks one
  const items = Array.isArray(orderRow.items)
    ? (orderRow.items as Array<{ sellerId?: string; price: number; quantity: number }>)
    : [];
  const addr = (orderRow.address ?? {}) as Record<string, unknown>;
  const sellerId =
    (typeof addr._sellerId === "string" && addr._sellerId) ||
    items[0]?.sellerId ||
    "seller-default";
  const grossAmount = Math.max(
    0,
    Number(orderRow.subtotal ?? 0) - Number(orderRow.coupon_discount ?? 0)
  );
  let sellerName = "Marketplace Seller";
  let commissionPct = 10;
  let deliveryFee = appConfig.shippingFeePerOrder;

  const sRes = await sbFetch(
    env.url,
    env.serviceKey,
    `sellers?id=eq.${encodeURIComponent(sellerId)}&select=id,store_name,custom_commission_pct,custom_shipping_fee`
  ).catch(() => null);
  if (sRes && sRes.ok) {
    const sRows = (await sRes.json()) as Array<{
      store_name?: string;
      custom_commission_pct?: number | null;
      custom_shipping_fee?: number | null;
    }>;
    if (sRows[0]) {
      sellerName = sRows[0].store_name || sellerName;
      if (typeof sRows[0].custom_commission_pct === "number") {
        commissionPct = sRows[0].custom_commission_pct;
      }
      if (typeof sRows[0].custom_shipping_fee === "number") {
        deliveryFee = sRows[0].custom_shipping_fee;
      }
    }
  }

  const platformCommission = Math.round((grossAmount * commissionPct) / 100);
  const netSellerPayout = Math.max(0, grossAmount - platformCommission - deliveryFee);
  const record: ServerPayoutRecord = {
    id: `PAY-${orderId.replace(/[^A-Z0-9]/gi, "")}`,
    orderId,
    sellerId,
    sellerName,
    grossAmount,
    commissionPct,
    platformCommission,
    deliveryFee,
    netSellerPayout,
    status: "Pending",
    createdAt: new Date().toISOString(),
  };

  const insRes = await sbFetch(env.url, env.serviceKey, "payout_ledger?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([
      {
        id: record.id,
        order_id: record.orderId,
        seller_id: record.sellerId,
        seller_name: record.sellerName,
        gross_amount: record.grossAmount,
        commission_pct: record.commissionPct,
        platform_commission: record.platformCommission,
        delivery_fee: record.deliveryFee,
        net_seller_payout: record.netSellerPayout,
        status: record.status,
        created_at: record.createdAt,
      },
    ]),
  });
  if (!insRes.ok) {
    console.error("[PAYOUT_LEDGER_ERROR] Failed to create server payout row", await insRes.text());
    return null;
  }
  return record;
}

export async function sendPayoutNotificationEmails(params: {
  payout: ServerPayoutRecord;
  paymentMethod: string;
  paymentStatus: string;
}): Promise<void> {
  const { payout, paymentMethod, paymentStatus } = params;
  const env = getSupabaseEnv();
  let sellerEmail = "";
  if (env && payout.sellerId) {
    const sRes = await sbFetch(
      env.url,
      env.serviceKey,
      `sellers?id=eq.${encodeURIComponent(payout.sellerId)}&select=email,order_notification_email`
    ).catch(() => null);
    if (sRes && sRes.ok) {
      const sRows = (await sRes.json()) as Array<{
        email?: string;
        order_notification_email?: string;
      }>;
      sellerEmail = (sRows[0]?.order_notification_email || sRows[0]?.email || "").trim();
    }
  }

  const lines = [
    `Order ID: ${payout.orderId}`,
    `Ledger ID: ${payout.id}`,
    `Store: ${payout.sellerName}`,
    `Payment: ${paymentMethod} (${paymentStatus})`,
    `Gross Amount: ${formatPrice(payout.grossAmount)}`,
    `Platform Commission (${payout.commissionPct}%): -${formatPrice(payout.platformCommission)}`,
    `Shipping Deduction: -${formatPrice(payout.deliveryFee)}`,
    `Net Seller Payout: ${formatPrice(payout.netSellerPayout)}`,
    `Settlement Status: ${payout.status}`,
  ];
  const text = lines.join("\n");
  const html = `
    <h2>Payout Ledger Added — ${payout.orderId}</h2>
    <p><strong>Ledger ID:</strong> ${payout.id} • <strong>Store:</strong> ${payout.sellerName}</p>
    <p><strong>Payment:</strong> ${paymentMethod} (${paymentStatus})</p>
    <hr />
    <p>
      <strong>Gross Amount:</strong> ${formatPrice(payout.grossAmount)}<br />
      <strong>Platform Commission (${payout.commissionPct}%):</strong> −${formatPrice(payout.platformCommission)}<br />
      <strong>Shipping Deduction:</strong> −${formatPrice(payout.deliveryFee)}<br />
      <strong>Net Seller Payout:</strong> ${formatPrice(payout.netSellerPayout)}
    </p>
    <p><strong>Status:</strong> ${payout.status}</p>
    <p style="color:#6B7280;font-size:12px;margin-top:16px;">${appConfig.appName} — ${appConfig.tagline}</p>
  `;

  if (sellerEmail) {
    await sendEmailMessage({
      to: sellerEmail,
      subject: `[${appConfig.appName}] Payout Added: ${payout.orderId} — Net ${formatPrice(payout.netSellerPayout)} (${payout.status})`,
      html,
      text,
    });
  }

  const ownerEmail = getOwnerNotificationEmail();
  await sendEmailMessage({
    to: ownerEmail,
    subject: `[${appConfig.appName}] Payout Ledger Record: ${payout.orderId} — ${payout.sellerName} (Net ${formatPrice(payout.netSellerPayout)})`,
    html,
    text,
  });
}

export async function finalizePrepaidOrder(params: {
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  orderId?: string;
  source: "client_verify" | "webhook" | "admin_sync";
}): Promise<{
  ok: boolean;
  alreadyPaid?: boolean;
  orderId?: string;
  orderIds?: string[];
  emailResults?: Array<{ recipient: string; role: string; provider: string; sent: boolean; error?: string }>;
  error?: string;
}> {
  const env = getSupabaseEnv();
  if (!env) {
    return { ok: false, error: "Database not configured" };
  }

  // Locate matching order row(s)
  let rows: Array<Record<string, unknown>> = [];
  if (params.orderId) {
    // Only strip a multi-seller split suffix (4th segment, e.g. OM-2026-9314-1 -> OM-2026-9314).
    // NEVER strip the random order number from OM-2026-9314 (that would match OM-2026-% across all orders!).
    const splitMatch = params.orderId.match(/^(OM-\d{4}-\d+)(?:-\d+)?$/);
    const baseId = splitMatch ? splitMatch[1] : params.orderId;
    const filter = splitMatch
      ? `or=(id.eq.${encodeURIComponent(baseId)},id.like.${encodeURIComponent(`${baseId}-%`)})`
      : `id=eq.${encodeURIComponent(params.orderId)}`;
    const r = await sbFetch(env.url, env.serviceKey, `orders?${filter}&select=*`);
    if (r.ok) rows = (await r.json()) as Array<Record<string, unknown>>;
  }

  if (rows.length === 0 && params.gatewayOrderId) {
    const r = await sbFetch(
      env.url,
      env.serviceKey,
      `orders?address->>_gatewayOrderId=eq.${encodeURIComponent(params.gatewayOrderId)}&select=*`
    );
    if (r.ok) rows = (await r.json()) as Array<Record<string, unknown>>;
  }

  if (rows.length === 0) {
    console.error("[ORDER_FINALIZE_ERROR] Order not found", {
      orderId: params.orderId,
      gatewayOrderId: params.gatewayOrderId,
      source: params.source,
    });
    return { ok: false, error: "Order not found for payment" };
  }

  const allAlreadyPaid = rows.every((row) => row.payment_status === "Paid");
  if (allAlreadyPaid) {
    return {
      ok: true,
      alreadyPaid: true,
      orderId: String(rows[0].id),
      orderIds: rows.map((r) => String(r.id)),
    };
  }

  const nowIso = new Date().toISOString();
  const timeLabel = new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Deduct stock exactly once if not already deducted at order creation
  const itemsNeedingStock = rows.flatMap((row) => {
    const addr = (row.address ?? {}) as Record<string, unknown>;
    if (addr._stockDeducted === true) return [];
    return Array.isArray(row.items)
      ? (row.items as Array<{ productId: string; variantId: string; quantity: number }>)
      : [];
  });

  if (itemsNeedingStock.length > 0) {
    const stockRes = await adjustProductStockServer(
      env.url,
      env.serviceKey,
      itemsNeedingStock,
      -1
    );
    if (!stockRes.ok) {
      console.error("[ORDER_FINALIZE_STOCK_WARNING]", stockRes.error, {
        orderIds: rows.map((r) => r.id),
      });
    }
  }

  // Mark every split order Paid + Confirmed idempotently
  const normalizedForEmail: Array<{
    id: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    total: number;
    paymentMethod: string;
    paymentStatus: string;
    address: Record<string, string>;
    items: Array<{
      sellerId: string;
      title: string;
      variantLabel: string;
      quantity: number;
      price: number;
    }>;
  }> = [];

  for (const row of rows) {
    const rowId = String(row.id);
    const prevAddr = (row.address ?? {}) as Record<string, unknown>;
    const prevTimeline = Array.isArray(row.timeline) ? row.timeline : [];
    const nextStatus =
      row.status === "Pending" || row.status === "Pending Payment"
        ? "Confirmed"
        : String(row.status);

    const nextAddr: Record<string, unknown> = {
      ...prevAddr,
      _stockDeducted: true,
      _paidAt: prevAddr._paidAt || nowIso,
      _paidSource: prevAddr._paidSource || params.source,
      ...(params.gatewayOrderId ? { _gatewayOrderId: params.gatewayOrderId } : {}),
      ...(params.gatewayPaymentId ? { _gatewayPaymentId: params.gatewayPaymentId } : {}),
    };

    const nextTimeline = [
      ...prevTimeline,
      {
        status: nextStatus,
        timestamp: timeLabel,
        note: `Prepaid payment confirmed (${params.gatewayPaymentId || params.source})`,
      },
    ];

    await sbFetch(
      env.url,
      env.serviceKey,
      `orders?id=eq.${encodeURIComponent(rowId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          payment_status: "Paid",
          status: nextStatus,
          address: nextAddr,
          timeline: nextTimeline,
        }),
      }
    );

    normalizedForEmail.push({
      id: rowId,
      customerName: String(row.customer_name ?? ""),
      customerPhone: String(row.customer_phone ?? ""),
      customerEmail:
        typeof prevAddr._customerEmail === "string" ? prevAddr._customerEmail : undefined,
      total: Number(row.total ?? 0),
      paymentMethod: String(row.payment_method ?? "UPI"),
      paymentStatus: "Paid",
      address: prevAddr as Record<string, string>,
      items: Array.isArray(row.items)
        ? (row.items as Array<{
            sellerId: string;
            title: string;
            variantLabel: string;
            quantity: number;
            price: number;
          }>)
        : [],
    });
  }

  // Send emails once (if not previously notified)
  const firstAddr = (rows[0].address ?? {}) as Record<string, unknown>;
  let emailResults: Array<{
    recipient: string;
    role: string;
    provider: string;
    sent: boolean;
    error?: string;
  }> = [];

  if (!firstAddr._emailNotifiedAt) {
    // Ensure every order has its own payout_ledger row BEFORE sending the combined Order + Ledger email
    const ensuredPayouts: ServerPayoutRecord[] = [];
    for (const row of rows) {
      const payoutRec = await ensurePayoutLedgerRecord(row);
      if (payoutRec) ensuredPayouts.push(payoutRec);
    }

    const emailOut = await sendOrderConfirmationEmails({
      orders: normalizedForEmail,
      payouts: ensuredPayouts,
    });
    emailResults = emailOut.results;
    const anySent = emailOut.results.some((r) => r.sent);
    const errors = emailOut.results
      .filter((r) => !r.sent && r.error)
      .map((r) => `${r.role}: ${r.error}`)
      .join("; ");

    await sbFetch(
      env.url,
      env.serviceKey,
      `orders?id=eq.${encodeURIComponent(String(rows[0].id))}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          address: {
            ...firstAddr,
            _stockDeducted: true,
            _paidAt: nowIso,
            _paidSource: params.source,
            ...(params.gatewayOrderId ? { _gatewayOrderId: params.gatewayOrderId } : {}),
            ...(params.gatewayPaymentId ? { _gatewayPaymentId: params.gatewayPaymentId } : {}),
            ...(anySent ? { _emailNotifiedAt: nowIso } : {}),
            ...(errors ? { _emailError: errors.slice(0, 400) } : {}),
          },
        }),
      }
    );

    const custEmail =
      typeof firstAddr._customerEmail === "string" ? firstAddr._customerEmail : "";
    if (custEmail) {
      void sendPushNotification(custEmail, {
        title: `Order ${rows[0].id} Confirmed`,
        body: "Your payment has been received and your order is confirmed!",
        url: `/orders/${rows[0].id}`,
      });
    }
  }

  return {
    ok: true,
    alreadyPaid: false,
    orderId: String(rows[0].id),
    orderIds: rows.map((r) => String(r.id)),
    emailResults,
  };
}

export async function clearServerCartForUser(userKey?: string) {
  if (!userKey) return;
  const env = getSupabaseEnv();
  if (!env) return;
  try {
    await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(`UST-${userKey.toLowerCase()}`)}`,
      {
        method: "PATCH",
        body: JSON.stringify({}),
      }
    );
  } catch {
    // non-fatal
  }
}

export type OrderWithGateway = Order & {
  payouts?: PayoutLedgerEntry[];
};
