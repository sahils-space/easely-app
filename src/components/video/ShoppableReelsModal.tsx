"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getYouTubeEmbedUrl } from "@/lib/videoAds";
import { Product, VideoAd } from "@/types/store";

export function ShoppableReelsModal({
  videos,
  initialIndex,
  onClose,
}: {
  videos: VideoAd[];
  initialIndex: number;
  onClose: () => void;
}) {
  const { visibleProducts, addToCart } = useStore();
  const [index, setIndex] = useState(initialIndex);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const trackedViewsRef = useRef<Set<string>>(new Set());

  const current = videos[index] ?? videos[0];

  const goTo = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(videos.length - 1, nextIdx));
    setIndex(clamped);
    setProgress(0);
    setIsPaused(false);
  }, [videos.length]);

  useEffect(() => {
    if (!current) return;
    if (!trackedViewsRef.current.has(current.id)) {
      trackedViewsRef.current.add(current.id);
      fetch(`/api/videos/${encodeURIComponent(current.id)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "view" }),
      }).catch(() => undefined);
    }
  }, [current]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" && index < videos.length - 1) {
        goTo(index + 1);
      }
      if (e.key === "ArrowUp" && index > 0) {
        goTo(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, videos.length, onClose, goTo]);

  if (!current) return null;

  const taggedProducts: Product[] = current.linkedProductIds
    .map((id) => visibleProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const ytUrl =
    current.sourceType === "youtube_shorts"
      ? getYouTubeEmbedUrl(current.videoUrl, isMuted)
      : null;

  const togglePlayPause = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => undefined);
      setIsPaused(false);
    } else {
      videoRef.current.pause();
      setIsPaused(true);
    }
  };

  const trackProductClick = (videoId: string) => {
    fetch(`/api/videos/${encodeURIComponent(videoId)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "product_click" }),
    }).catch(() => undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Shoppable Video Reels"
      onTouchStart={(e) => {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartYRef.current === null) return;
        const dy = (e.changedTouches[0]?.clientY ?? 0) - touchStartYRef.current;
        touchStartYRef.current = null;
        if (dy < -60 && index < videos.length - 1) goTo(index + 1);
        if (dy > 60 && index > 0) goTo(index - 1);
      }}
    >
      {/* Top Close & Navigation */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close video player"
        className="fixed right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>

      {videos.length > 1 && (
        <div className="fixed right-4 top-1/2 z-50 hidden -translate-y-1/2 flex-col gap-2 sm:flex">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
            aria-label="Previous video"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md disabled:opacity-30 hover:bg-white/25"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={index === videos.length - 1}
            onClick={() => goTo(index + 1)}
            aria-label="Next video"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md disabled:opacity-30 hover:bg-white/25"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Vertical 9:16 Reel Stage */}
      <div className="relative flex h-full w-full max-w-md flex-col justify-between overflow-hidden bg-black sm:h-[90vh] sm:rounded-3xl sm:border sm:border-white/10">
        {/* Progress Bar */}
        <div className="absolute left-0 right-0 top-0 z-30 h-1 bg-white/20">
          <div
            className="h-full bg-[#00B14F] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Video Element */}
        <div className="relative flex-1 bg-black">
          {ytUrl ? (
            <iframe
              key={`${current.id}-${isMuted}`}
              src={ytUrl}
              title={current.title}
              className="h-full w-full border-0"
              allow="autoplay; encrypted-media"
            />
          ) : (
            <video
              ref={videoRef}
              key={current.id}
              src={current.videoUrl}
              poster={current.thumbnailUrl}
              autoPlay
              loop
              playsInline
              muted={isMuted}
              onClick={togglePlayPause}
              onTimeUpdate={(e) => {
                const vid = e.currentTarget;
                if (vid.duration > 0) {
                  setProgress(Math.round((vid.currentTime / vid.duration) * 100));
                }
              }}
              className="h-full w-full cursor-pointer object-cover"
            />
          )}

          {/* Mute / Unmute Pill */}
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="absolute left-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-extrabold text-white backdrop-blur-md hover:bg-black/75"
          >
            {isMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5" /> Tap to Unmute
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#00B14F]" /> Sound On
              </>
            )}
          </button>

          {!ytUrl && isPaused && (
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label="Play video"
              className="absolute left-1/2 top-1/2 z-30 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md"
            >
              <Play className="h-7 w-7 fill-white" />
            </button>
          )}
          {!ytUrl && !isPaused && (
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label="Pause video"
              className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/90 sm:hidden"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Bottom Overlay: Seller Info, Caption & Tagged Product Cards */}
        <div className="z-30 space-y-2.5 bg-gradient-to-t from-black via-black/90 to-transparent px-4 pb-5 pt-8">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/shop/${current.sellerSlug}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white hover:underline"
            >
              <span>{current.sellerName}</span>
              {current.sellerVerified && (
                <BadgeCheck className="h-4 w-4 text-[#00B14F]" />
              )}
            </Link>
            <span className="text-[10px] font-bold text-white/70">
              {index + 1} / {videos.length}
            </span>
          </div>

          <p className="line-clamp-2 text-xs font-medium text-white/90">
            {current.title}
          </p>

          {/* Tagged Products */}
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pt-1">
            {taggedProducts.map((p) => {
              const v = p.variants[0];
              const outOfStock = (v?.stock ?? 0) <= 0;
              return (
                <div
                  key={p.id}
                  className="flex min-w-[260px] flex-1 items-center gap-2.5 rounded-2xl bg-white p-2.5 text-[#111827] shadow-lg"
                >
                  <img
                    src={p.images[0]}
                    alt={p.title}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#111827]">
                      {p.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-xs font-black text-[#00B14F]">
                        {formatPrice(v?.price ?? 0)}
                      </span>
                      {p.deliveryType === "free" && (
                        <span className="rounded-full bg-[#E6F9EE] px-1.5 py-0.5 text-[9px] font-extrabold text-[#00796B]">
                          Free Delivery
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={`/product/${p.slug}`}
                      onClick={() => {
                        trackProductClick(current.id);
                        onClose();
                      }}
                      className="rounded-xl border border-[#E5E7EB] px-2.5 py-1.5 text-[11px] font-extrabold text-[#111827] hover:bg-[#F7F8FA]"
                    >
                      View
                    </Link>
                    {v && !outOfStock && (
                      <button
                        type="button"
                        onClick={() => {
                          trackProductClick(current.id);
                          addToCart(p.id, v.id, 1);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#00B14F] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#009944] active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    )}
                    {outOfStock && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-gray-100 px-2 py-1.5 text-[10px] font-bold text-gray-500">
                        <ShoppingBag className="h-3 w-3" /> Sold Out
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
