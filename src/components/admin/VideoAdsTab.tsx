"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  MousePointerClick,
  Pause,
  Sparkles,
  Trash2,
  Video,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getYouTubeEmbedUrl } from "@/lib/videoAds";
import { VideoAd, VideoAdStatus } from "@/types/store";

export function VideoAdsTab() {
  const { products, platformSettings, updatePlatformSettings } = useStore();
  const [videos, setVideos] = useState<VideoAd[]>([]);
  const [loading, setLoading] = useState(true);
  const autoApprove = platformSettings.autoApproveVerifiedVideos !== false;

  useEffect(() => {
    let active = true;
    fetch("/api/admin/videos", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; videos?: VideoAd[] }) => {
        if (active && d.ok && Array.isArray(d.videos)) {
          setVideos(d.videos);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateVideo = async (
    id: string,
    patch: { status?: VideoAdStatus; isFeatured?: boolean }
  ) => {
    const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { ok?: boolean; video?: VideoAd };
    if (res.ok && data.ok && data.video) {
      setVideos((prev) => prev.map((v) => (v.id === id ? data.video! : v)));
    }
  };

  const deleteVideo = async (id: string) => {
    const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setVideos((prev) => prev.filter((v) => v.id !== id));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
            <Video className="h-4 w-4 text-[#0C831F]" />
            Shoppable Video Ads Moderation ({videos.length})
          </h2>
          <p className="text-xs text-[#6B7280]">
            Preview, approve, feature on homepage, pause, or remove seller video reels.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs font-extrabold text-[#111827]">
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={(e) =>
              updatePlatformSettings({
                autoApproveVerifiedVideos: e.target.checked,
              })
            }
            className="h-4 w-4 accent-[#0C831F]"
          />
          Auto-approve videos from Official Verified sellers
        </label>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
          Loading seller videos...
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
          No seller video ads uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {videos.map((v) => {
            const ytUrl =
              v.sourceType === "youtube_shorts"
                ? getYouTubeEmbedUrl(v.videoUrl, true)
                : null;
            const taggedTitles = v.linkedProductIds
              .map((pid) => products.find((p) => p.id === pid)?.title || pid)
              .join(", ");

            return (
              <div
                key={v.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs sm:flex-row"
              >
                <div className="h-52 w-32 shrink-0 overflow-hidden rounded-xl bg-black">
                  {ytUrl ? (
                    <iframe
                      src={ytUrl}
                      title={v.title}
                      className="h-full w-full border-0"
                      allow="autoplay; encrypted-media"
                    />
                  ) : (
                    <video
                      src={v.videoUrl}
                      poster={v.thumbnailUrl}
                      controls
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-[#111827] text-sm">
                        {v.title}
                      </p>
                      <p className="text-[11px] font-bold text-[#00796B]">
                        {v.sellerName} {v.sellerVerified ? "✓ Official" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {v.isFeatured && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                          ★ Featured
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          v.status === "approved"
                            ? "bg-[#ECFDF5] text-[#0C831F]"
                            : v.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : v.status === "paused"
                                ? "bg-slate-100 text-slate-600"
                                : "bg-red-50 text-red-600"
                        }`}
                      >
                        {v.status.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#4B5563]">
                    <strong>Tagged:</strong> {taggedTitles || "None"}
                  </p>

                  <div className="flex items-center gap-4 text-[11px] font-bold text-[#6B7280]">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {v.views} views
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MousePointerClick className="h-3.5 w-3.5" /> {v.productClicks} clicks
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => void updateVideo(v.id, { status: "approved" })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0C831F] px-2.5 py-1.5 font-bold text-white hover:bg-[#096A19]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void updateVideo(v.id, { isFeatured: !v.isFeatured })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                        v.isFeatured
                          ? "bg-amber-500 text-white"
                          : "border border-[#E5E7EB] text-[#111827]"
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {v.isFeatured ? "Unfeature" : "Feature on Home"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateVideo(v.id, { status: "paused" })}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 font-bold text-[#374151]"
                    >
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateVideo(v.id, { status: "rejected" })}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 font-bold text-red-600"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteVideo(v.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 font-bold text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
