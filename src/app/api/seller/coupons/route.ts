import { NextRequest, NextResponse } from "next/server";
import { mapClientCouponToDb, mapDbCouponToClient } from "@/lib/couponCodec";
import { Coupon } from "@/types/store";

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
    return NextResponse.json({ ok: false, coupons: [] });
  }

  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  const res = await sbFetch(env.url, env.serviceKey, "coupons?select=*");
  if (!res.ok) {
    return NextResponse.json({ ok: false, coupons: [] }, { status: 500 });
  }
  const rows = (await res.json()) as Array<Record<string, unknown>>;
  let coupons = rows.map(mapDbCouponToClient);
  if (sellerId) {
    coupons = coupons.filter((c) => c.sellerId === sellerId);
  }
  return NextResponse.json(
    { ok: true, coupons },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Supabase not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as { coupon?: Coupon };
    const c = body.coupon;
    if (!c || !c.code?.trim()) {
      return NextResponse.json({ ok: false, error: "Coupon code is required" }, { status: 400 });
    }

    const cleanCode = c.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cleanCode) {
      return NextResponse.json({ ok: false, error: "Code must be alphanumeric" }, { status: 400 });
    }

    const normalized: Coupon = {
      ...c,
      id: c.id || `cpn-${Date.now()}`,
      code: cleanCode,
      description: c.description?.trim() || `${cleanCode} Store Offer`,
      discountValue: Math.max(1, Number(c.discountValue) || 1),
      minOrder: Math.max(0, Number(c.minOrder) || 0),
      isActive: c.isActive !== false,
    };

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "coupons?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify([mapClientCouponToDb(normalized)]),
      }
    );
    if (!res.ok) {
      const errTxt = await res.text();
      return NextResponse.json({ ok: false, error: errTxt || "Failed to save coupon" }, { status: 500 });
    }

    const saved = (await res.json()) as Array<Record<string, unknown>>;
    return NextResponse.json({
      ok: true,
      coupon: saved[0] ? mapDbCouponToClient(saved[0]) : normalized,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Supabase not configured" }, { status: 503 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "id is required" }, { status: 400 });
  }

  const res = await sbFetch(
    env.url,
    env.serviceKey,
    `coupons?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: "Failed to delete coupon" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
