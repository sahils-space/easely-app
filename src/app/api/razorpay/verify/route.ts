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
    const body = (await req.json()) as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      orderId?: string;
    };

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = body;
    if (!razorpay_payment_id) {
      return NextResponse.json(
        { verified: false, error: "Missing payment ID" },
        { status: 400 }
      );
    }

    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const isLiveKey = keyId.startsWith("rzp_live_");

    if (!keySecret) {
      if (isLiveKey) {
        console.error("[RAZORPAY_VERIFY_ERROR] RAZORPAY_KEY_SECRET is missing for live key.");
        return NextResponse.json(
          {
            verified: false,
            error: "Server payment verification secret is missing (RAZORPAY_KEY_SECRET). Payment will be reconciled once configured.",
          },
          { status: 500 }
        );
      }
      // Test simulator mode only (non-live key)
      const finalized = orderId
        ? await finalizePrepaidOrder({
            orderId,
            gatewayOrderId: razorpay_order_id,
            gatewayPaymentId: razorpay_payment_id,
            source: "client_verify",
          })
        : { ok: true, alreadyPaid: false };
      return NextResponse.json({
        verified: true,
        mode: "test_simulator",
        finalized: finalized.ok,
        alreadyPaid: finalized.alreadyPaid,
        orderId: finalized.orderId ?? orderId,
      });
    }

    if (!razorpay_order_id || !razorpay_signature) {
      return NextResponse.json(
        { verified: false, error: "Missing Razorpay order ID or signature" },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!safeEqualHex(expected, razorpay_signature)) {
      console.error("[RAZORPAY_VERIFY_ERROR] Invalid HMAC signature", {
        razorpay_order_id,
        razorpay_payment_id,
      });
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // Finalize order server-side (idempotent: marks Paid + Confirmed, deducts stock once, sends emails)
    const finalized = await finalizePrepaidOrder({
      orderId,
      gatewayOrderId: razorpay_order_id,
      gatewayPaymentId: razorpay_payment_id,
      source: "client_verify",
    });

    if (!finalized.ok) {
      console.error("[RAZORPAY_VERIFY_FINALIZE_WARNING]", finalized.error, {
        orderId,
        razorpay_order_id,
        razorpay_payment_id,
      });
    }

    return NextResponse.json({
      verified: true,
      mode: isLiveKey ? "live" : "test",
      finalized: finalized.ok,
      alreadyPaid: finalized.alreadyPaid,
      orderId: finalized.orderId ?? orderId,
    });
  } catch (err) {
    console.error("[RAZORPAY_VERIFY_EXCEPTION]", err);
    return NextResponse.json(
      { verified: false, error: "Verification failed" },
      { status: 400 }
    );
  }
}
