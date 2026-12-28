import { NextRequest, NextResponse } from "next/server";
import { buildVideoAdDbRow, getSupabaseEnv, mapRowToVideoAd, sbFetch } from "@/lib/videoAds";
import { VideoAd } from "@/types/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      sellerId?: string;
      action?: "pause" | "activate";
      title?: string;
    };
    const sellerId = body.sellerId?.trim();
    if (!sellerId) {
      return NextResponse.json({ ok: false, error: "sellerId required" }, { status: 400 });
    }

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const existing = rows[0] ? mapRowToVideoAd(rows[0]) : null;

    if (!existing || existing.sellerId !== sellerId) {
      return NextResponse.json({ ok: false, error: "Video not found" }, { status: 404 });
    }

    const updated: VideoAd = {
      ...existing,
      ...(body.title?.trim() ? { title: body.title.trim() } : {}),
      ...(body.action === "pause"
        ? { status: "paused" }
        : body.action === "activate" && existing.status === "paused"
          ? { status: "approved" }
          : {}),
    };

    const saveRes = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([buildVideoAdDbRow(updated)]),
      }
    );

    if (!saveRes.ok) {
      return NextResponse.json({ ok: false, error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, video: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  const env = getSupabaseEnv();
  if (!env || !sellerId) {
    return NextResponse.json({ ok: false, error: "Missing parameters" }, { status: 400 });
  }

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const existing = rows[0] ? mapRowToVideoAd(rows[0]) : null;
    if (!existing || existing.sellerId !== sellerId) {
      return NextResponse.json({ ok: false, error: "Video not found" }, { status: 404 });
    }

    await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Delete failed" }, { status: 500 });
  }
}
