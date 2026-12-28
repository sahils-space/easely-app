import { NextRequest, NextResponse } from "next/server";
import { Order, OrderStatus, PayoutLedgerEntry, PlatformSettings } from "@/types/store";
import { calculateDeliveryFee, DeliveryType } from "@/lib/deliveryFee";
import { evaluateCodEligibility } from "@/lib/codRules";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sanitizeReferralCode } from "@/lib/referral";
import { isFlashSaleActiveNow, mapRowToFlashSale } from "@/lib/flashSales";
import { sendPushNotification } from "@/lib/webPush";
import {
  adjustProductStockServer,
  ensurePayoutLedgerRecord,
  sendOrderConfirmationEmails,
  sendPayoutNotificationEmails,
} from "@/lib/orderFinalizer";

export const dynamic = "force-dynamic";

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

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }
  const orderId = req.nextUrl.searchParams.get("id")?.trim();
  const gatewayOrderId = req.nextUrl.searchParams.get("gatewayOrderId")?.trim();
  if (!orderId && !gatewayOrderId) {
    return NextResponse.json({ ok: false, error: "id or gatewayOrderId required" }, { status: 400 });
  }

  const query = orderId
    ? `orders?id=eq.${encodeURIComponent(orderId)}&select=id,status,payment_status,payment_method,total,address`
    : `orders?address->>_gatewayOrderId=eq.${encodeURIComponent(gatewayOrderId!)}&select=id,status,payment_status,payment_method,total,address`;
  const res = await sbFetch(env.url, env.serviceKey, query);
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: "Failed to check order" }, { status: 500 });
  }
  const rows = (await res.json()) as Array<Record<string, unknown>>;
  const row = rows[0];
  if (!row) {
    return NextResponse.json({ ok: false, found: false }, { status: 404 });
  }
  const addr = (row.address ?? {}) as Record<string, unknown>;
  return NextResponse.json({
    ok: true,
    found: true,
    id: String(row.id),
    status: String(row.status),
    paymentStatus: String(row.payment_status),
    paymentMethod: String(row.payment_method),
    total: Number(row.total ?? 0),
    gatewayOrderId: typeof addr._gatewayOrderId === "string" ? addr._gatewayOrderId : undefined,
    gatewayPaymentId: typeof addr._gatewayPaymentId === "string" ? addr._gatewayPaymentId : undefined,
    emailNotifiedAt: typeof addr._emailNotifiedAt === "string" ? addr._emailNotifiedAt : undefined,
  });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit({
    key: `orders:${getClientIp(req)}`,
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      orders?: Order[];
      payouts?: PayoutLedgerEntry[];
      precreatePendingPayment?: boolean;
    };
    const orders = Array.isArray(body.orders) ? body.orders : [];
    const payouts = Array.isArray(body.payouts) ? body.payouts : [];
    const isPendingPrepaid = Boolean(body.precreatePendingPayment);

    if (orders.length === 0) {
      return NextResponse.json({ ok: false, error: "No orders provided" }, { status: 400 });
    }

    const allItems = orders.flatMap((o) =>
      o.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
      }))
    );

    // Only deduct stock immediately for non-pending orders (COD).
    // Prepaid orders deduct stock inside finalizePrepaidOrder() once payment succeeds.
    if (!isPendingPrepaid) {
      const stockRes = await adjustProductStockServer(env.url, env.serviceKey, allItems, -1);
      if (!stockRes.ok) {
        return NextResponse.json({ ok: false, error: stockRes.error }, { status: 409 });
      }
    }

    // Fetch authoritative product deliveryType from Supabase
    const uniqueProductIds = Array.from(new Set(allItems.map((i) => i.productId)));
    const deliveryTypeMap = new Map<string, DeliveryType>();
    if (uniqueProductIds.length > 0) {
      const idFilter = uniqueProductIds.map((id) => `"${id.replace(/"/g, "")}"`).join(",");
      const prodRes = await sbFetch(
        env.url,
        env.serviceKey,
        `products?id=in.(${encodeURIComponent(idFilter)})&select=id,specs`
      );
      if (prodRes.ok) {
        const prodRows = (await prodRes.json()) as Array<{
          id: string;
          specs?: Record<string, string> | null;
        }>;
        for (const row of prodRows) {
          deliveryTypeMap.set(
            row.id,
            row.specs?._deliveryType === "free" ? "free" : "standard"
          );
        }
      }
    }

    // Fetch authoritative platformSettings & active flash sales from Supabase
    let platformCfg: Partial<PlatformSettings> = {};
    const flashPriceMap = new Map<string, number>();
    const [cfgRes, flsRes] = await Promise.all([
      sbFetch(
        env.url,
        env.serviceKey,
        "product_reports?id=eq.CFG-PLATFORM&select=notes"
      ),
      sbFetch(
        env.url,
        env.serviceKey,
        "product_reports?id=like.FLS-*&select=*"
      ),
    ]);
    if (cfgRes.ok) {
      const cfgRows = (await cfgRes.json()) as Array<{ notes?: string }>;
      if (cfgRows[0]?.notes) {
        try {
          platformCfg = JSON.parse(cfgRows[0].notes) as Partial<PlatformSettings>;
        } catch {
          // ignore
        }
      }
    }
    if (flsRes.ok) {
      const flsRows = (await flsRes.json()) as Array<Record<string, unknown>>;
      const nowMs = Date.now();
      for (const row of flsRows) {
        const sale = mapRowToFlashSale(row);
        if (sale && isFlashSaleActiveNow(sale, nowMs)) {
          flashPriceMap.set(sale.productId, sale.flashPrice);
        }
      }
    }

    const normalizedOrders = orders.map((o) => {
      const updatedItems = o.items.map((item) => {
        const fp = flashPriceMap.get(item.productId);
        if (fp !== undefined && fp < item.price) {
          return { ...item, price: fp };
        }
        return item;
      });
      const updatedSubtotal = updatedItems.reduce(
        (sum, i) => sum + i.price * i.quantity,
        0
      );
      return { ...o, items: updatedItems, subtotal: updatedSubtotal };
    });

    const combinedAfterCoupon = normalizedOrders.reduce(
      (sum, o) => sum + Math.max(0, Number(o.subtotal ?? 0) - Number(o.couponDiscount ?? 0)),
      0
    );
    const combinedItemsWithDelivery = normalizedOrders.flatMap((o) =>
      o.items.map((item) => ({
        deliveryType: deliveryTypeMap.get(item.productId) ?? ("standard" as DeliveryType),
        price: item.price,
        quantity: item.quantity,
      }))
    );
    const serverDelivery = calculateDeliveryFee({
      items: combinedItemsWithDelivery,
      subtotal: combinedAfterCoupon,
      pincode: orders[0]?.address?.pincode,
      config: {
        defaultDeliveryFee: platformCfg.defaultDeliveryFee,
        freeDeliveryAbove: platformCfg.freeDeliveryAbove,
        freeDeliveryPincodes: platformCfg.freeDeliveryPincodes,
      },
    });

    const isCodOrder = orders[0]?.paymentMethod === "COD";
    const codCheck = evaluateCodEligibility({
      pincode: orders[0]?.address?.pincode,
      orderTotal: combinedAfterCoupon + serverDelivery.fee,
      rules: platformCfg.codRules,
    });
    if (isCodOrder && !codCheck.eligible) {
      return NextResponse.json(
        { ok: false, error: codCheck.reason || "Cash on Delivery is not available for this order." },
        { status: 400 }
      );
    }
    const authoritativeCodFee = isCodOrder ? codCheck.handlingFee : 0;

    // Never trust client-supplied Paid status for prepaid orders!
    const safePaymentStatus = isPendingPrepaid || !isCodOrder ? "Pending" : "Pending";
    const safeOrderStatus: OrderStatus = isPendingPrepaid ? "Pending Payment" : "Pending";

    const dbOrders = normalizedOrders.map((o, idx) => {
      const authoritativeFee = idx === 0 ? serverDelivery.fee : 0;
      const orderCodFee = idx === 0 ? authoritativeCodFee : 0;
      const authoritativeTotal = Math.max(
        0,
        Number(o.subtotal ?? 0) - Number(o.couponDiscount ?? 0) + authoritativeFee + orderCodFee
      );
      const cleanRef = sanitizeReferralCode(o.referralSource);
      return {
        id: o.id,
        customer_id: o.customerUserId || o.customerId || "guest",
        customer_name: o.customerName,
        customer_phone: o.customerPhone,
        address: {
          ...o.address,
          ...(o.customerEmail ? { _customerEmail: o.customerEmail.toLowerCase() } : {}),
          ...(o.sellerId ? { _sellerId: o.sellerId } : {}),
          ...(cleanRef ? { _referralSource: cleanRef } : {}),
          ...(o.courierName ? { _courierName: o.courierName } : {}),
          ...(o.trackingId ? { _trackingId: o.trackingId } : {}),
          ...(o.trackingUrl ? { _trackingUrl: o.trackingUrl } : {}),
          ...(o.gatewayOrderId ? { _gatewayOrderId: o.gatewayOrderId } : {}),
          ...(!isPendingPrepaid ? { _stockDeducted: true } : { _stockDeducted: false }),
          _deliveryReason: serverDelivery.reason,
        },
        items: o.items,
        subtotal: o.subtotal,
        product_discount: o.productDiscount,
        coupon_code: o.couponCode ?? null,
        coupon_discount: o.couponDiscount,
        delivery_fee: authoritativeFee,
        total: authoritativeTotal,
        payment_method: o.paymentMethod,
        payment_status: safePaymentStatus,
        status: safeOrderStatus,
        eta_text: o.etaText,
        delivery_slot: o.deliverySlot,
        timeline: isPendingPrepaid
          ? [
              {
                status: "Pending Payment",
                timestamp: o.createdAt,
                note: "Awaiting online payment confirmation",
              },
            ]
          : o.timeline,
        created_at: o.createdAt,
      };
    });

    const ordRes = await sbFetch(env.url, env.serviceKey, "orders?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(dbOrders),
    });
    if (!ordRes.ok) {
      const txt = await ordRes.text();
      console.error("[ORDER_CREATE_ERROR]", txt);
      return NextResponse.json({ ok: false, error: txt || "Order save failed" }, { status: 500 });
    }

    if (payouts.length > 0) {
      const dbPayouts = payouts.map((p) => ({
        id: p.id,
        order_id: p.orderId,
        seller_id: p.sellerId,
        seller_name: p.sellerName,
        gross_amount: p.grossAmount,
        commission_pct: p.commissionPct,
        platform_commission: p.platformCommission,
        delivery_fee: p.deliveryFee,
        net_seller_payout: p.netSellerPayout,
        status: p.status,
        transaction_ref: p.transactionRef ?? null,
        settled_at: p.settledAt ?? null,
        created_at: p.createdAt,
      }));

      const payRes = await sbFetch(env.url, env.serviceKey, "payout_ledger?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(dbPayouts),
      });
      if (!payRes.ok) {
        console.error("[PAYOUT_LEDGER_ERROR]", await payRes.text());
      }
    }

    // For COD orders, trigger server-side dual order emails AND separate payout emails immediately
    if (!isPendingPrepaid && isCodOrder) {
      const emailPayloadOrders = dbOrders.map((row) => ({
        id: row.id,
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        customerEmail:
          typeof row.address._customerEmail === "string"
            ? row.address._customerEmail
            : undefined,
        total: row.total,
        paymentMethod: row.payment_method,
        paymentStatus: row.payment_status,
        address: row.address,
        items: row.items,
      }));
      const emailOut = await sendOrderConfirmationEmails({
        orders: emailPayloadOrders,
        payouts,
      });
      for (const row of dbOrders) {
        const payoutRec = await ensurePayoutLedgerRecord(row);
        if (payoutRec) {
          await sendPayoutNotificationEmails({
            payout: payoutRec,
            paymentMethod: row.payment_method,
            paymentStatus: row.payment_status,
          });
        }
      }
      if (emailOut.results.some((r) => r.sent)) {
        await sbFetch(
          env.url,
          env.serviceKey,
          `orders?id=eq.${encodeURIComponent(dbOrders[0].id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              address: {
                ...dbOrders[0].address,
                _emailNotifiedAt: new Date().toISOString(),
              },
            }),
          }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      orderId: dbOrders[0].id,
      total: dbOrders.reduce((s, r) => s + r.total, 0),
      paymentStatus: safePaymentStatus,
      status: safeOrderStatus,
    });
  } catch (err) {
    console.error("[ORDER_CREATE_EXCEPTION]", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Order failed" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      orderId?: string;
      status?: OrderStatus;
      note?: string;
      courierName?: string;
      trackingId?: string;
      trackingUrl?: string;
      cancelByCustomer?: boolean;
    };

    const orderId = body.orderId?.trim();
    if (!orderId) {
      return NextResponse.json({ ok: false, error: "orderId required" }, { status: 400 });
    }

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `orders?id=eq.${encodeURIComponent(orderId)}&select=*`
    );
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const prevStatus = String(existing.status ?? "Pending") as OrderStatus;
    const nextStatus = (body.cancelByCustomer ? "Cancelled" : body.status) ?? prevStatus;

    if (
      body.cancelByCustomer &&
      !["Pending", "Pending Payment", "Confirmed", "Packed", "Ready to Ship"].includes(prevStatus)
    ) {
      return NextResponse.json(
        { ok: false, error: "Order cannot be cancelled after it has been dispatched." },
        { status: 400 }
      );
    }

    const prevAddr = (existing.address ?? {}) as Record<string, unknown>;
    // Restore stock when transitioning into Cancelled only if stock was previously deducted
    if (nextStatus === "Cancelled" && prevStatus !== "Cancelled" && prevAddr._stockDeducted !== false) {
      const items = Array.isArray(existing.items)
        ? (existing.items as Array<{ productId: string; variantId: string; quantity: number }>)
        : [];
      await adjustProductStockServer(env.url, env.serviceKey, items, 1);
    }

    const nextAddr = {
      ...prevAddr,
      ...(body.courierName !== undefined ? { _courierName: body.courierName } : {}),
      ...(body.trackingId !== undefined ? { _trackingId: body.trackingId } : {}),
      ...(body.trackingUrl !== undefined ? { _trackingUrl: body.trackingUrl } : {}),
    };

    const prevTimeline = Array.isArray(existing.timeline) ? existing.timeline : [];
    const nextTimeline =
      nextStatus !== prevStatus
        ? [
            ...prevTimeline,
            {
              status: nextStatus,
              timestamp: new Date().toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              }),
              note:
                body.note ||
                (nextStatus === "Cancelled"
                  ? "Cancelled and stock restored"
                  : `Order marked as ${nextStatus}`),
            },
          ]
        : prevTimeline;

    const patchRes = await sbFetch(
      env.url,
      env.serviceKey,
      `orders?id=eq.${encodeURIComponent(orderId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          address: nextAddr,
          timeline: nextTimeline,
        }),
      }
    );

    if (!patchRes.ok) {
      return NextResponse.json({ ok: false, error: "Failed to update order" }, { status: 500 });
    }

    if (nextStatus === "Dispatched" || nextStatus === "Delivered") {
      const custEmail =
        typeof prevAddr._customerEmail === "string" ? prevAddr._customerEmail : "";
      if (custEmail) {
        void sendPushNotification(custEmail, {
          title: `Order ${orderId} ${nextStatus}`,
          body:
            nextStatus === "Dispatched"
              ? "Your order has been dispatched!"
              : "Your Easely order has been delivered.",
          url: `/orders/${orderId}`,
        });
      }
    }

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
