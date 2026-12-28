import { VideoAd, VideoAdStatus, VideoSourceType } from "@/types/store";

export function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace(/^\//, "").split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/shorts/")[1]?.split("/")[0] || null;
      }
      if (u.pathname.startsWith("/embed/")) {
        return u.pathname.split("/embed/")[1]?.split("/")[0] || null;
      }
      return u.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeEmbedUrl(url: string, muted = true): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=${muted ? 1 : 0}&loop=1&playlist=${encodeURIComponent(id)}&playsinline=1&rel=0`;
}

export function getYouTubeThumbnailUrl(url: string): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
}

export function detectVideoSourceType(url: string): VideoSourceType {
  if (extractYouTubeId(url)) return "youtube_shorts";
  if (url.startsWith("/uploads/") || url.includes("/storage/v1/object/public/")) {
    return "upload";
  }
  return "direct_url";
}

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export async function sbFetch(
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

export function mapRowToVideoAd(row: Record<string, unknown>): VideoAd | null {
  const id = String(row.id ?? "");
  if (!id.startsWith("VID-")) return null;
  try {
    const parsed = JSON.parse(String(row.notes ?? "{}")) as Partial<VideoAd>;
    return {
      id,
      sellerId: String(parsed.sellerId || row.seller_id || ""),
      sellerSlug: String(parsed.sellerSlug || ""),
      sellerName: String(parsed.sellerName || row.seller_name || "Store"),
      sellerVerified: Boolean(parsed.sellerVerified),
      title: String(parsed.title || row.product_title || "Product Reel"),
      videoUrl: String(parsed.videoUrl || ""),
      thumbnailUrl: parsed.thumbnailUrl || undefined,
      sourceType: (parsed.sourceType as VideoSourceType) || "direct_url",
      linkedProductIds: Array.isArray(parsed.linkedProductIds)
        ? parsed.linkedProductIds
        : [],
      status: (parsed.status as VideoAdStatus) || "pending",
      isFeatured: Boolean(parsed.isFeatured),
      views: Number(parsed.views ?? 0),
      productClicks: Number(parsed.productClicks ?? 0),
      createdAt: String(parsed.createdAt || row.created_at || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function buildVideoAdDbRow(video: VideoAd) {
  return {
    id: video.id,
    product_id: null,
    product_title: video.title,
    seller_id: video.sellerId || null,
    seller_name: video.sellerName || "Store",
    reason: "Misbehavior",
    notes: JSON.stringify(video),
    reporter_name: "VideoAd",
    status: video.status === "approved" ? "Actioned" : "Open",
    resolution_note: null,
    created_at: video.createdAt,
  };
}
