import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import {
  finalizePrepaidOrder,
  getEmailProviderStatus,
  sendOrderConfirmationEmails,
} from "@/lib/orderFinalizer";

export const dynamic = "force-dynamic";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch(url: string, serviceKey: string, path: string, init?: RequestInit) {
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

export async function POST(req: NextRequest) {
  if (!isOwnerRequest(req)) {
    return NextResponse.json({ ok: false, error: "Admin auth required" }, { status: 403 });
  }
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      orderId?: string;
      action?: "sync_payment" | "resend_email";
      gatewayPaymentId?: string;
    };

    const orderId = body.orderId?.trim();
    const action = body.action;
    if (!orderId || !action) {
      return NextResponse.json({ ok: false, error: "orderId and action required" }, { status: 400 });
    }

    const r = await sbFetch(
      env.url,
      env.serviceKey,
      `orders?id=eq.${encodeURIComponent(orderId)}&select=*`
    );
    const rows = r.ok ? ((await r.json()) as Array<Record<string, unknown>>) : [];
    const row = rows[0];
    if (!row) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }
    const addr = (row.address ?? {}) as Record<string, unknown>;

    if (action === "resend_email") {
      const emailOut = await sendOrderConfirmationEmails({
        orders: [
          {
            id: String(row.id),
            customerName: String(row.customer_name ?? ""),
            customerPhone: String(row.customer_phone ?? ""),
            customerEmail:
              typeof addr._customerEmail === "string" ? addr._customerEmail : undefined,
            total: Number(row.total ?? 0),
            paymentMethod: String(row.payment_method ?? ""),
            paymentStatus: String(row.payment_status ?? ""),
            address: addr as Record<string, string>,
            items: Array.isArray(row.items)
              ? (row.items as Array<{
                  sellerId: string;
                  title: string;
                  variantLabel: string;
                  quantity: number;
                  price: number;
                }>)
              : [],
          },
        ],
      });

      const anySent = emailOut.results.some((x) => x.sent);
      if (anySent) {
        await sbFetch(
          env.url,
          env.serviceKey,
          `orders?id=eq.${encodeURIComponent(orderId)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              address: {
                ...addr,
                _emailNotifiedAt: new Date().toISOString(),
                _emailError: "",
              },
            }),
          }
        );
      }

      return NextResponse.json({
        ok: true,
        sent: anySent,
        results: emailOut.results,
        providerStatus: getEmailProviderStatus(),
      });
    }

    // action === "sync_payment"
    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          ok: false,
          error: "RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured on the server.",
        },
        { status: 500 }
      );
    }

    const gatewayOrderId =
      typeof addr._gatewayOrderId === "string" ? addr._gatewayOrderId : "";
    const manualPaymentId =
      body.gatewayPaymentId?.trim() ||
      (typeof addr._gatewayPaymentId === "string" ? addr._gatewayPaymentId : "");

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    let matchedPaymentId = "";
    let matchedOrderId = gatewayOrderId;

    if (gatewayOrderId) {
      const pRes = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(gatewayOrderId)}/payments`,
        {
          headers: { Authorization: `Basic ${auth}` },
          cache: "no-store",
        }
      );
      if (pRes.ok) {
        const pData = (await pRes.json()) as {
          items?: Array<{ id: string; status: string }>;
        };
        const paid = pData.items?.find(
          (i) => i.status === "captured" || i.status === "authorized"
        );
        if (paid) matchedPaymentId = paid.id;
      }
    } else if (manualPaymentId) {
      const pRes = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(manualPaymentId)}`,
        {
          headers: { Authorization: `Basic ${auth}` },
          cache: "no-store",
        }
      );
      if (pRes.ok) {
        const pData = (await pRes.json()) as {
          id?: string;
          order_id?: string;
          status?: string;
        };
        if (pData.status === "captured" || pData.status === "authorized") {
          matchedPaymentId = pData.id || manualPaymentId;
          matchedOrderId = pData.order_id || matchedOrderId;
        }
      }
    }

    if (!matchedPaymentId) {
      return NextResponse.json({
        ok: false,
        error: gatewayOrderId
          ? "No captured/authorized payment found in Razorpay for this order yet."
          : "No Razorpay Order ID attached to this order. Enter a Payment ID (pay_...) to sync.",
      });
    }

    const finalized = await finalizePrepaidOrder({
      orderId,
      gatewayOrderId: matchedOrderId || undefined,
      gatewayPaymentId: matchedPaymentId,
      source: "admin_sync",
    });

    return NextResponse.json({
      ok: finalized.ok,
      alreadyPaid: finalized.alreadyPaid,
      gatewayPaymentId: matchedPaymentId,
      emailResults: finalized.emailResults,
      error: finalized.error,
    });
  } catch (err) {
    console.error("[ADMIN_RECONCILE_ERROR]", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Reconcile failed" },
      { status: 500 }
    );
  }
}
