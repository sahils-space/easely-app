import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
    if (!razorpay_order_id || !razorpay_payment_id) {
      return NextResponse.json(
        { verified: false, error: "Missing payment or order ID" },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      // Test simulator mode
      return NextResponse.json({ verified: true, mode: "test_simulator" });
    }

    if (!razorpay_signature) {
      return NextResponse.json(
        { verified: false, error: "Missing Razorpay signature" },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = expected === razorpay_signature;
    if (!isValid) {
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    return NextResponse.json({ verified: true, mode: "live" });
  } catch {
    return NextResponse.json(
      { verified: false, error: "Verification failed" },
      { status: 400 }
    );
  }
}
