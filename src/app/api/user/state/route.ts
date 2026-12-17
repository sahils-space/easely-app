import { NextRequest, NextResponse } from "next/server";
import { CartItem } from "@/types/store";

export const dynamic = "force-dynamic";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function userStateId(email: string): string {
  const clean = email.trim().toLowerCase();
  const encoded = Buffer.from(clean, "utf8").toString("base64url");
  return `USR-${encoded}`;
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
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ ok: false, error: "Email required" }, { status: 400 });
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({
      ok: true,
      cart: [],
      wishlist: [],
      recentlyViewed: [],
    });
  }

  try {
    const id = userStateId(email);
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=notes`
    );
    if (!res.ok) {
      return NextResponse.json({ ok: true, cart: [], wishlist: [], recentlyViewed: [] });
    }
    const rows = (await res.json()) as Array<{ notes?: string }>;
    if (!rows[0]?.notes) {
      return NextResponse.json({ ok: true, cart: [], wishlist: [], recentlyViewed: [] });
    }
    const parsed = JSON.parse(rows[0].notes) as {
      cart?: CartItem[];
      wishlist?: string[];
      recentlyViewed?: string[];
    };
    return NextResponse.json({
      ok: true,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      recentlyViewed: Array.isArray(parsed.recentlyViewed)
        ? parsed.recentlyViewed.slice(0, 10)
        : [],
    });
  } catch {
    return NextResponse.json({ ok: true, cart: [], wishlist: [], recentlyViewed: [] });
  }
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      cart?: CartItem[];
      wishlist?: string[];
      recentlyViewed?: string[];
    };
    const email = body.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ ok: false, error: "Email required" }, { status: 400 });
    }

    const id = userStateId(email);
    const payload = {
      cart: Array.isArray(body.cart) ? body.cart : [],
      wishlist: Array.isArray(body.wishlist) ? body.wishlist : [],
      recentlyViewed: Array.isArray(body.recentlyViewed)
        ? body.recentlyViewed.slice(0, 10)
        : [],
    };

    const dbRow = {
      id,
      product_id: null,
      product_title: "User Sync State",
      seller_id: null,
      seller_name: "Easely",
      reason: "Misbehavior",
      notes: JSON.stringify(payload),
      reporter_name: email,
      status: "Dismissed",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([dbRow]),
      }
    );

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json(
        { ok: false, error: txt || "Failed to save user state" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, persisted: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
