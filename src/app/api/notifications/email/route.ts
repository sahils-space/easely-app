import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { appConfig, formatPrice } from "@/config/appConfig";

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function getOwnerEmail(): string {
  return (
    process.env.OWNER_EMAIL ||
    process.env.ADMIN_EMAIL ||
    appConfig.supportEmail
  ).trim();
}

async function sendEmail(
  mail: EmailPayload
): Promise<{ sent: boolean; provider: "resend" | "smtp" | "dry_run"; error?: string }> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddr =
    process.env.EMAIL_FROM?.trim() ||
    `${appConfig.appName} <${process.env.SMTP_USER || "no-reply@easely.store"}>`;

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
        console.error("[Email Notification][Resend Error]:", errText);
        return { sent: false, provider: "resend", error: errText };
      }
      return { sent: true, provider: "resend" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Resend failed";
      console.error("[Email Notification][Resend Exception]:", msg);
      return { sent: false, provider: "resend", error: msg };
    }
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: fromAddr,
        to: mail.to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "SMTP failed";
      console.error("[Email Notification][SMTP Error]:", msg);
      return { sent: false, provider: "smtp", error: msg };
    }
  }

  // Safe dry-run fallback when SMTP/Resend env keys are not yet configured
  console.info("[Email Notification][DRY_RUN]", {
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
  });
  return { sent: false, provider: "dry_run" };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type: "seller_payout_updated" | "order_placed";
      seller?: {
        id: string;
        storeName: string;
        ownerName: string;
        phone: string;
        email: string;
        orderNotificationEmail?: string;
        upiId?: string;
        bankAccount?: string;
        ifscCode?: string;
      };
      order?: {
        id: string;
        customerName: string;
        customerPhone: string;
        total: number;
        paymentMethod: string;
        address: {
          houseFlat: string;
          streetArea: string;
          town: string;
          district: string;
          pincode: string;
        };
        items: Array<{
          sellerId: string;
          title: string;
          variantLabel: string;
          quantity: number;
          price: number;
        }>;
      };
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
    };

    const ownerEmail = getOwnerEmail();
    const results: Array<{ recipient: string; provider: string; sent: boolean }> = [];

    if (body.type === "seller_payout_updated" && body.seller) {
      const s = body.seller;
      const subject = `[${appConfig.appName}] Seller Payout Account Updated: ${s.storeName}`;
      const text = [
        `Seller: ${s.storeName} (${s.ownerName})`,
        `Phone: ${s.phone} | Registered Email: ${s.email}`,
        `Order Notification Email: ${s.orderNotificationEmail || s.email}`,
        `UPI ID: ${s.upiId || "Not set"}`,
        `Bank Account: ${s.bankAccount || "Not set"}`,
        `IFSC: ${s.ifscCode || "Not set"}`,
      ].join("\n");
      const html = `
        <h2>Seller Payout Details Updated</h2>
        <p><strong>Store:</strong> ${s.storeName} (${s.ownerName})</p>
        <p><strong>Phone:</strong> ${s.phone} • <strong>Email:</strong> ${s.email}</p>
        <p><strong>Order Notification Email:</strong> ${s.orderNotificationEmail || s.email}</p>
        <hr />
        <p><strong>UPI ID:</strong> ${s.upiId || "Not set"}</p>
        <p><strong>Bank Account:</strong> ${s.bankAccount || "Not set"}</p>
        <p><strong>IFSC Code:</strong> ${s.ifscCode || "Not set"}</p>
      `;
      const res = await sendEmail({ to: ownerEmail, subject, html, text });
      results.push({ recipient: "OWNER_EMAIL", provider: res.provider, sent: res.sent });
      return NextResponse.json({ ok: true, results });
    }

    if (body.type === "order_placed" && body.order) {
      const order = body.order;
      const payouts = body.payouts ?? [];
      const sellerContacts = body.sellerContacts ?? [];
      const addrLine = `${order.address.houseFlat}, ${order.address.streetArea}, ${order.address.town}, ${order.address.district} - ${order.address.pincode}`;

      // 1. Notify each seller on their Order Notification Email
      for (const p of payouts) {
        const contact = sellerContacts.find((c) => c.sellerId === p.sellerId);
        const sellerEmail = contact?.notificationEmail?.trim();
        if (!sellerEmail) continue;

        const sellerItems = order.items.filter((i) => i.sellerId === p.sellerId);
        const itemsText = sellerItems
          .map(
            (i) =>
              `- ${i.title} (${i.variantLabel}) x ${i.quantity} = ${formatPrice(i.price * i.quantity)}`
          )
          .join("\n");

        const subject = `[${appConfig.appName}] New Order ${order.id} — Pack & Dispatch`;
        const text = [
          `Hello ${p.sellerName},`,
          `You have a new order ${order.id} (${order.paymentMethod}).`,
          `Items:\n${itemsText}`,
          `Customer: ${order.customerName} (${order.customerPhone})`,
          `Deliver To: ${addrLine}`,
          `Gross: ${formatPrice(p.grossAmount)} | Commission (${p.commissionPct}%): -${formatPrice(p.platformCommission)} | Shipping: -${formatPrice(p.deliveryFee)} | Your Net Payout: ${formatPrice(p.netSellerPayout)}`,
        ].join("\n\n");

        const html = `
          <h2>New Order Received: ${order.id}</h2>
          <p><strong>Store:</strong> ${p.sellerName} • <strong>Payment:</strong> ${order.paymentMethod}</p>
          <p><strong>Items:</strong><br/>${itemsText.replace(/\n/g, "<br/>")}</p>
          <p><strong>Customer:</strong> ${order.customerName} (${order.customerPhone})<br/><strong>Address:</strong> ${addrLine}</p>
          <hr />
          <p><strong>Gross:</strong> ${formatPrice(p.grossAmount)} | <strong>Commission (${p.commissionPct}%):</strong> −${formatPrice(p.platformCommission)} | <strong>Shipping:</strong> −${formatPrice(p.deliveryFee)}</p>
          <p><strong>Your Net Payout:</strong> ${formatPrice(p.netSellerPayout)}</p>
        `;
        const res = await sendEmail({ to: sellerEmail, subject, html, text });
        results.push({ recipient: sellerEmail, provider: res.provider, sent: res.sent });
      }

      // 2. Notify Platform Owner (OWNER_EMAIL)
      const sellerSummary = payouts
        .map(
          (p) =>
            `${p.sellerName}: Gross ${formatPrice(p.grossAmount)}, Commission (${p.commissionPct}%) ${formatPrice(p.platformCommission)}, Shipping ${formatPrice(p.deliveryFee)}, Net ${formatPrice(p.netSellerPayout)}`
        )
        .join("\n");

      const ownerSubject = `[${appConfig.appName}] New Order Alert: ${order.id} (${formatPrice(order.total)})`;
      const ownerText = [
        `New Order ${order.id} placed via ${order.paymentMethod}`,
        `Customer: ${order.customerName} (${order.customerPhone})`,
        `Address: ${addrLine}`,
        `Order Total: ${formatPrice(order.total)}`,
        `Seller Breakdown:\n${sellerSummary || "Storefront items"}`,
      ].join("\n\n");
      const ownerHtml = `
        <h2>New Platform Order: ${order.id}</h2>
        <p><strong>Total:</strong> ${formatPrice(order.total)} • <strong>Payment:</strong> ${order.paymentMethod}</p>
        <p><strong>Customer:</strong> ${order.customerName} (${order.customerPhone})<br/><strong>Address:</strong> ${addrLine}</p>
        <hr />
        <p><strong>Seller &amp; Margin Breakdown:</strong><br/>${sellerSummary.replace(/\n/g, "<br/>")}</p>
      `;
      const ownerRes = await sendEmail({
        to: ownerEmail,
        subject: ownerSubject,
        html: ownerHtml,
        text: ownerText,
      });
      results.push({
        recipient: "OWNER_EMAIL",
        provider: ownerRes.provider,
        sent: ownerRes.sent,
      });

      return NextResponse.json({ ok: true, results });
    }

    return NextResponse.json({ ok: false, error: "Invalid notification type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Notification failed" },
      { status: 500 }
    );
  }
}
