import { NextRequest, NextResponse } from "next/server";
import { encodeSellerWarnings, mapDbSellerToClient } from "@/lib/sellerPrefsCodec";
import { Seller } from "@/types/store";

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
    return NextResponse.json({ ok: false, error: "Supabase not configured" }, { status: 503 });
  }
  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  if (!sellerId) {
    return NextResponse.json({ ok: false, error: "sellerId required" }, { status: 400 });
  }

  const res = await sbFetch(
    env.url,
    env.serviceKey,
    `sellers?id=eq.${encodeURIComponent(sellerId)}&select=*`
  );
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: "Failed to fetch seller" }, { status: 500 });
  }
  const rows = (await res.json()) as Array<Record<string, unknown>>;
  if (!rows[0]) {
    return NextResponse.json({ ok: false, error: "Seller not found" }, { status: 404 });
  }

  return NextResponse.json(
    { ok: true, seller: mapDbSellerToClient(rows[0]) },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

async function handleUpdate(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Supabase not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      sellerId?: string;
      patch?: Partial<Seller>;
    };
    const sellerId = body.sellerId?.trim();
    const patch = body.patch ?? {};

    if (!sellerId) {
      return NextResponse.json({ ok: false, error: "sellerId is required" }, { status: 400 });
    }

    const existingRes = await sbFetch(
      env.url,
      env.serviceKey,
      `sellers?id=eq.${encodeURIComponent(sellerId)}&select=*`
    );
    if (!existingRes.ok) {
      return NextResponse.json({ ok: false, error: "Failed to load seller" }, { status: 500 });
    }
    const existingRows = (await existingRes.json()) as Array<Record<string, unknown>>;
    if (!existingRows[0]) {
      return NextResponse.json({ ok: false, error: "Seller not found" }, { status: 404 });
    }

    const currentSeller = mapDbSellerToClient(existingRows[0]);
    const mergedSeller: Seller = { ...currentSeller, ...patch };
    const encodedWarnings = encodeSellerWarnings(currentSeller.warnings, mergedSeller);

    const dbPatch: Record<string, unknown> = {
      warnings: encodedWarnings,
    };
    if (patch.storeName !== undefined) dbPatch.store_name = patch.storeName;
    if (patch.district !== undefined) dbPatch.district = patch.district;
    if (patch.pincode !== undefined) dbPatch.pincode = patch.pincode;
    if (patch.primaryCategory !== undefined) {
      dbPatch.primary_category = patch.primaryCategory;
    }

    const patchRes = await sbFetch(
      env.url,
      env.serviceKey,
      `sellers?id=eq.${encodeURIComponent(sellerId)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(dbPatch),
      }
    );
    if (!patchRes.ok) {
      const errTxt = await patchRes.text();
      return NextResponse.json(
        { ok: false, error: errTxt || "Failed to update seller settings" },
        { status: 500 }
      );
    }

    const updatedRows = (await patchRes.json()) as Array<Record<string, unknown>>;
    const updatedSeller = updatedRows[0]
      ? mapDbSellerToClient(updatedRows[0])
      : mergedSeller;

    return NextResponse.json(
      { ok: true, seller: updatedSeller },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  return handleUpdate(req);
}

export async function POST(req: NextRequest) {
  return handleUpdate(req);
}
