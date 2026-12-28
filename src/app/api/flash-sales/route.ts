import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import {
  buildFlashSaleDbRow,
  isFlashSaleActiveNow,
  mapRowToFlashSale,
} from "@/lib/flashSales";
import { getSupabaseEnv, sbFetch } from "@/lib/videoAds";
import { FlashSaleItem } from "@/types/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, flashSales: [] });
  }

  const includeAll =
    req.nextUrl.searchParams.get("all") === "1" && (await isOwnerRequest(req));

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=like.FLS-*&select=*&order=created_at.desc"
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const all = rows
      .map(mapRowToFlashSale)
      .filter((s): s is FlashSaleItem => Boolean(s));

    const flashSales = includeAll
      ? all
      : all.filter((s) => isFlashSaleActiveNow(s));

    return NextResponse.json(
      { ok: true, flashSales },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: true, flashSales: [] });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json(
      { ok: false, error: "Owner authorization required" },
      { status: 403 }
    );
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json(
      { ok: false, error: "Database not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      productId?: string;
      flashPrice?: number;
      startTime?: string;
      endTime?: string;
      maxQuantity?: number | null;
      isActive?: boolean;
    };

    const productId = body.productId?.trim();
    const flashPrice = Math.max(1, Number(body.flashPrice) || 0);
    const startTime = body.startTime || new Date().toISOString();
    const endTime = body.endTime;

    if (!productId || !endTime || flashPrice <= 0) {
      return NextResponse.json(
        { ok: false, error: "Product, flash price, and end time are required." },
        { status: 400 }
      );
    }

    const sale: FlashSaleItem = {
      id: `FLS-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      productId,
      flashPrice,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      maxQuantity:
        typeof body.maxQuantity === "number" && body.maxQuantity > 0
          ? Math.round(body.maxQuantity)
          : null,
      soldCount: 0,
      isActive: body.isActive !== false,
      createdAt: new Date().toISOString(),
    };

    await sbFetch(env.url, env.serviceKey, "product_reports", {
      method: "POST",
      body: JSON.stringify([buildFlashSaleDbRow(sale)]),
    });

    return NextResponse.json({ ok: true, flashSale: sale });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json(
      { ok: false, error: "Owner authorization required" },
      { status: 403 }
    );
  }
  const id = req.nextUrl.searchParams.get("id")?.trim();
  const env = getSupabaseEnv();
  if (!env || !id) {
    return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });
  }

  await sbFetch(
    env.url,
    env.serviceKey,
    `product_reports?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );

  return NextResponse.json({ ok: true });
}
