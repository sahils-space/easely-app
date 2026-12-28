import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const linked = Boolean(keyId);
  const fullServerVerified = Boolean(keyId && keySecret);
  const keyPreview = keyId
    ? `${keyId.slice(0, 10)}...${keyId.slice(-4)}`
    : null;

  return NextResponse.json({
    linked,
    fullServerVerified,
    mode: fullServerVerified ? "live" : linked ? "live_key_only" : "test_simulator",
    keyPreview,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      amountInRupees?: number;
      receipt?: string;
      notes?: Record<string, string>;
    };

    const amountInRupees = Math.max(1, Math.round(Number(body.amountInRupees) || 1));
    const amountPaise = amountInRupees * 100;
    const receipt = body.receipt || `rcpt_${Date.now()}`;

    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: body.notes ?? {},
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          { error: `Razorpay order creation failed: ${errText}` },
          { status: 502 }
        );
      }

      const data = (await res.json()) as { id: string; amount: number; currency: string };
      return NextResponse.json({
        mode: "live",
        orderId: data.id,
        amount: data.amount,
        currency: data.currency,
        keyId,
      });
    }

    if (keyId) {
      return NextResponse.json({
        mode: "live_key_only",
        orderId: "",
        amount: amountPaise,
        currency: "INR",
        keyId,
      });
    }

    // Out-of-the-box test-mode fallback when Razorpay keys are not yet in .env.local
    return NextResponse.json({
      mode: "test_simulator",
      orderId: `order_rzp_${Date.now()}`,
      amount: amountPaise,
      currency: "INR",
      keyId: "rzp_test_demo",
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid Razorpay order request" },
      { status: 400 }
    );
  }
}
