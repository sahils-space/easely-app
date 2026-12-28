import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import { getSupabaseEnv, mapRowToVideoAd, sbFetch } from "@/lib/videoAds";
import { VideoAd } from "@/types/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json({ ok: false, error: "Owner authorization required" }, { status: 403 });
  }
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, videos: [] });
  }

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=like.VID-*&select=*&order=created_at.desc"
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const videos = rows
      .map(mapRowToVideoAd)
      .filter((v): v is VideoAd => Boolean(v));
    return NextResponse.json(
      { ok: true, videos },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: true, videos: [] });
  }
}
