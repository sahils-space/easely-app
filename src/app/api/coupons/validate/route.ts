import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  CartValidationLine,
  mapDbCouponToClient,
  validateCouponForItems,
} from "@/lib/couponCodec";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit({
    key: `coupon:${getClientIp(req)}`,
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: `Too many attempts. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, message: "Coupons service unavailable." }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      code?: string;
      items?: CartValidationLine[];
    };
    const cleanCode = String(body.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    const items = Array.isArray(body.items) ? body.items : [];

    if (!cleanCode) {
      return NextResponse.json({ ok: false, message: "Please enter a coupon code." });
    }

    const res = await fetch(
      `${url}/rest/v1/coupons?code=eq.${encodeURIComponent(cleanCode)}&select=*`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json({ ok: false, message: "Could not validate coupon." }, { status: 500 });
    }

    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const coupon = rows[0] ? mapDbCouponToClient(rows[0]) : undefined;
    const result = validateCouponForItems(coupon, items);

    return NextResponse.json(
      {
        ok: result.ok,
        coupon: result.ok ? coupon : null,
        discountAmount: result.discountAmount,
        message: result.message,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid coupon request." }, { status: 400 });
  }
}
