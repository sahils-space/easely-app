import { NextRequest, NextResponse } from "next/server";
import { buildVideoAdDbRow, getSupabaseEnv, mapRowToVideoAd, sbFetch } from "@/lib/videoAds";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true });
  }

  try {
    const body = (await req.json()) as { event?: "view" | "product_click" };
    const event = body.event === "product_click" ? "product_click" : "view";

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    if (!res.ok) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const existing = rows[0] ? mapRowToVideoAd(rows[0]) : null;
    if (!existing) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const updated = {
      ...existing,
      views: event === "view" ? existing.views + 1 : existing.views,
      productClicks:
        event === "product_click"
          ? existing.productClicks + 1
          : existing.productClicks,
    };

    await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([buildVideoAdDbRow(updated)]),
      }
    );

    return NextResponse.json({
      ok: true,
      views: updated.views,
      productClicks: updated.productClicks,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
