import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import { buildVideoAdDbRow, getSupabaseEnv, mapRowToVideoAd, sbFetch } from "@/lib/videoAds";
import { VideoAd, VideoAdStatus } from "@/types/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json({ ok: false, error: "Owner authorization required" }, { status: 403 });
  }

  const { id } = await context.params;
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      status?: VideoAdStatus;
      isFeatured?: boolean;
    };

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const existing = rows[0] ? mapRowToVideoAd(rows[0]) : null;
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Video not found" }, { status: 404 });
    }

    const updated: VideoAd = {
      ...existing,
      ...(body.status ? { status: body.status } : {}),
      ...(typeof body.isFeatured === "boolean"
        ? { isFeatured: body.isFeatured }
        : {}),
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

    return NextResponse.json({ ok: true, video: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json({ ok: false, error: "Owner authorization required" }, { status: 403 });
  }

  const { id } = await context.params;
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  await sbFetch(
    env.url,
    env.serviceKey,
    `product_reports?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );

  return NextResponse.json({ ok: true });
}
