import { NextRequest, NextResponse } from "next/server";
import { getSupabaseEnv, mapRowToVideoAd, sbFetch } from "@/lib/videoAds";
import { mapDbSellerToClient } from "@/lib/sellerPrefsCodec";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, videos: [] });
  }

  const sellerSlug = req.nextUrl.searchParams.get("sellerSlug")?.trim();
  const productId = req.nextUrl.searchParams.get("productId")?.trim();
  const featuredOnly = req.nextUrl.searchParams.get("featured") === "true";

  try {
    const [vidRes, sellRes] = await Promise.all([
      sbFetch(
        env.url,
        env.serviceKey,
        "product_reports?id=like.VID-*&select=*&order=created_at.desc"
      ),
      sbFetch(env.url, env.serviceKey, "sellers?select=*"),
    ]);

    if (!vidRes.ok) {
      return NextResponse.json({ ok: true, videos: [] });
    }

    const vidRows = (await vidRes.json()) as Array<Record<string, unknown>>;
    const sellRows = sellRes.ok
      ? ((await sellRes.json()) as Array<Record<string, unknown>>)
      : [];
    const sellersMap = new Map(
      sellRows.map((s) => {
        const mapped = mapDbSellerToClient(s);
        return [mapped.id, mapped];
      })
    );

    const videos = vidRows
      .map(mapRowToVideoAd)
      .filter((v): v is NonNullable<typeof v> => {
        if (!v || v.status !== "approved") return false;
        const seller = sellersMap.get(v.sellerId);
        if (seller && (seller.isPaused || seller.status !== "active")) {
          return false;
        }
        if (sellerSlug && v.sellerSlug !== sellerSlug) return false;
        if (productId && !v.linkedProductIds.includes(productId)) return false;
        if (featuredOnly && !v.isFeatured) return false;
        return true;
      })
      .map((v) => {
        const seller = sellersMap.get(v.sellerId);
        return {
          ...v,
          sellerVerified: seller?.isOfficialVerified ?? v.sellerVerified,
          sellerName: seller?.storeName ?? v.sellerName,
        };
      });

    return NextResponse.json(
      { ok: true, videos },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: true, videos: [] });
  }
}
