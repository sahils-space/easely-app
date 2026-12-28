"use client";

import React, { useEffect, useState } from "react";
import { Play, Sparkles } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { VideoAd } from "@/types/store";
import { ShoppableReelsModal } from "@/components/video/ShoppableReelsModal";

export function ShopByVideoRail({
  title = "Shop by Video",
  subtitle = "Watch quick product reels & add directly to cart",
  sellerSlug,
  productId,
}: {
  title?: string;
  subtitle?: string;
  sellerSlug?: string;
  productId?: string;
}) {
  const { visibleProducts } = useStore();
  const [videos, setVideos] = useState<VideoAd[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (sellerSlug) params.set("sellerSlug", sellerSlug);
    if (productId) params.set("productId", productId);
    const qs = params.toString() ? `?${params.toString()}` : "";

    fetch(`/api/videos${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; videos?: VideoAd[] }) => {
        if (active && d.ok && Array.isArray(d.videos)) {
          setVideos(d.videos);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [sellerSlug, productId]);

  if (videos.length === 0) return null;

  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-extrabold text-[#111827] sm:text-lg">
            <Sparkles className="h-4 w-4 text-[#00B14F]" />
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#6B7280]">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {videos.map((v, idx) => {
          const tagged = v.linkedProductIds
            .map((id) => visibleProducts.find((p) => p.id === id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));
          const minPrice =
            tagged.length > 0
              ? Math.min(...tagged.map((p) => p.variants[0]?.price ?? 0))
              : null;
          const posterImg = v.thumbnailUrl || tagged[0]?.images[0];

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative aspect-[9/16] w-36 shrink-0 overflow-hidden rounded-2xl border border-[#F3F4F6] bg-[#111827] text-left shadow-xs transition active:scale-[0.98] sm:w-44"
            >
              {posterImg ? (
                <img
                  src={posterImg}
                  alt={v.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <video
                  src={v.videoUrl}
                  preload="metadata"
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              )}

              {/* Subtle Play Icon */}
              <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition group-hover:scale-110">
                <Play className="h-4 w-4 fill-white" />
              </span>

              {/* Starting Price Pill */}
              {minPrice !== null && minPrice > 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-[#00B14F] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                  From {formatPrice(minPrice)}
                </span>
              )}

              {/* Bottom Caption */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2.5 text-white">
                <p className="line-clamp-2 text-[11px] font-extrabold leading-tight">
                  {v.title}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-white/80">
                  {v.sellerName}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {activeIndex !== null && (
        <ShoppableReelsModal
          videos={videos}
          initialIndex={activeIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}
