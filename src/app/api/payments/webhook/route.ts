import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { finalizePrepaidOrder } from "@/lib/orderFinalizer";

export const dynamic = "force-dynamic";

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  try {
    // IMPORTANT: Always read raw text body for Razorpay webhook HMAC signature verification
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature")?.trim() || "";
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";

    if (!webhookSecret) {
      console.error("[RAZORPAY_WEBHOOK_ERROR] RAZORPAY_WEBHOOK_SECRET is not configured.");
      return NextResponse.json(
        { ok: false, error: "Webhook secret not configured" },
        { status: 500 }
      );
    }

    if (!signature) {
      return NextResponse.json(
        { ok: false, error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!safeEqualHex(expected, signature)) {
      console.error("[RAZORPAY_WEBHOOK_ERROR] Signature mismatch");
      return NextResponse.json(
        { ok: false, error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            status?: string;
            amount?: number;
            notes?: Record<string, string>;
          };
        };
        order?: {
          entity?: {
            id?: string;
            notes?: Record<string, string>;
          };
        };
      };
    };

    const event = payload.event || "";
    if (event !== "payment.captured" && event !== "order.paid") {
      return NextResponse.json({ ok: true, ignored: true, event });
    }

    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const gatewayOrderId = paymentEntity?.order_id || orderEntity?.id;
    const gatewayPaymentId = paymentEntity?.id;
    const internalOrderId =
      paymentEntity?.notes?.easelyOrderId || orderEntity?.notes?.easelyOrderId;

    if (!gatewayOrderId && !internalOrderId) {
      console.error("[RAZORPAY_WEBHOOK_ERROR] Missing order identifiers in event", event);
      return NextResponse.json({ ok: true, ignored: true, reason: "missing_order_id" });
    }

    const finalized = await finalizePrepaidOrder({
      orderId: internalOrderId,
      gatewayOrderId,
      gatewayPaymentId,
      source: "webhook",
    });

    console.info("[RAZORPAY_WEBHOOK_PROCESSED]", {
      event,
      gatewayOrderId,
      gatewayPaymentId,
      ok: finalized.ok,
      alreadyPaid: finalized.alreadyPaid,
      orderId: finalized.orderId,
    });

    return NextResponse.json({
      ok: finalized.ok,
      alreadyPaid: finalized.alreadyPaid,
      orderId: finalized.orderId,
    });
  } catch (err) {
    console.error("[RAZORPAY_WEBHOOK_EXCEPTION]", err);
    return NextResponse.json({ ok: false, error: "Webhook error" }, { status: 400 });
  }
}
