import { NextRequest, NextResponse } from "next/server";
import {
  buildVideoAdDbRow,
  detectVideoSourceType,
  getSupabaseEnv,
  getYouTubeThumbnailUrl,
  mapRowToVideoAd,
  sbFetch,
} from "@/lib/videoAds";
import { mapDbSellerToClient } from "@/lib/sellerPrefsCodec";
import { getSellerSlug } from "@/lib/shopWindows";
import { PlatformSettings, VideoAd } from "@/types/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  if (!sellerId) {
    return NextResponse.json(
      { ok: false, error: "sellerId required" },
      { status: 400 }
    );
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, videos: [] });
  }

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=like.VID-*&seller_id=eq.${encodeURIComponent(sellerId)}&select=*&order=created_at.desc`
    );
    if (!res.ok) {
      return NextResponse.json({ ok: true, videos: [] });
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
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

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json(
      { ok: false, error: "Database not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      sellerId?: string;
      title?: string;
      videoUrl?: string;
      thumbnailUrl?: string;
      linkedProductIds?: string[];
    };

    const sellerId = body.sellerId?.trim();
    const title = body.title?.trim();
    const videoUrl = body.videoUrl?.trim();
    const linkedProductIds = Array.isArray(body.linkedProductIds)
      ? body.linkedProductIds.slice(0, 3)
      : [];

    if (!sellerId || !title || !videoUrl || linkedProductIds.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Caption, video URL/file, and 1–3 tagged products are required.",
        },
        { status: 400 }
      );
    }

    // Verify seller exists and is active, and verify product ownership
    const [sellRes, allSellRes, prodRes, cfgRes] = await Promise.all([
      sbFetch(
        env.url,
        env.serviceKey,
        `sellers?id=eq.${encodeURIComponent(sellerId)}&select=*`
      ),
      sbFetch(env.url, env.serviceKey, "sellers?select=*"),
      sbFetch(
        env.url,
        env.serviceKey,
        `products?seller_id=eq.${encodeURIComponent(sellerId)}&select=id`
      ),
      sbFetch(
        env.url,
        env.serviceKey,
        "product_reports?id=eq.CFG-PLATFORM&select=notes"
      ),
    ]);

    const sellRows = sellRes.ok
      ? ((await sellRes.json()) as Array<Record<string, unknown>>)
      : [];
    if (!sellRows[0]) {
      return NextResponse.json(
        { ok: false, error: "Seller account not found." },
        { status: 404 }
      );
    }
    const seller = mapDbSellerToClient(sellRows[0]);
    if (seller.status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Only approved active sellers can publish Video Ads." },
        { status: 403 }
      );
    }

    const allSellers = allSellRes.ok
      ? ((await allSellRes.json()) as Array<Record<string, unknown>>).map(
          mapDbSellerToClient
        )
      : [seller];
    const ownedProductIds = new Set(
      (prodRes.ok
        ? ((await prodRes.json()) as Array<{ id: string }>)
        : []
      ).map((p) => p.id)
    );
    const validLinkedIds = linkedProductIds.filter((id) =>
      ownedProductIds.has(id)
    );
    if (validLinkedIds.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Tagged products must belong to your store." },
        { status: 400 }
      );
    }

    let autoApproveVerified = true;
    if (cfgRes.ok) {
      const cfgRows = (await cfgRes.json()) as Array<{ notes?: string }>;
      if (cfgRows[0]?.notes) {
        try {
          const parsed = JSON.parse(cfgRows[0].notes) as Partial<PlatformSettings>;
          if (typeof parsed.autoApproveVerifiedVideos === "boolean") {
            autoApproveVerified = parsed.autoApproveVerifiedVideos;
          }
        } catch {
          // ignore
        }
      }
    }

    const sourceType = detectVideoSourceType(videoUrl);
    const autoThumb =
      body.thumbnailUrl?.trim() ||
      (sourceType === "youtube_shorts" ? getYouTubeThumbnailUrl(videoUrl) : undefined) ||
      undefined;

    const status =
      seller.isOfficialVerified && autoApproveVerified ? "approved" : "pending";

    const newVideo: VideoAd = {
      id: `VID-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      sellerId: seller.id,
      sellerSlug: getSellerSlug(seller, allSellers),
      sellerName: seller.storeName,
      sellerVerified: seller.isOfficialVerified,
      title,
      videoUrl,
      thumbnailUrl: autoThumb,
      sourceType,
      linkedProductIds: validLinkedIds,
      status,
      isFeatured: false,
      views: 0,
      productClicks: 0,
      createdAt: new Date().toISOString(),
    };

    const saveRes = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports",
      {
        method: "POST",
        body: JSON.stringify([buildVideoAdDbRow(newVideo)]),
      }
    );

    if (!saveRes.ok) {
      const txt = await saveRes.text();
      return NextResponse.json(
        { ok: false, error: txt || "Failed to save video" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, video: newVideo });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
