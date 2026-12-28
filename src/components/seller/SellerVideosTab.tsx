"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Film,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { resizeImageToDataUrl } from "@/lib/imageUpload";
import { getYouTubeEmbedUrl } from "@/lib/videoAds";
import { Product, Seller, VideoAd } from "@/types/store";

const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

function captureVideoFirstFrame(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.src = url;
      const timeout = setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(undefined);
      }, 3000);
      video.onloadeddata = () => {
        video.currentTime = Math.min(0.3, video.duration || 0);
      };
      video.onseeked = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = Math.min(540, video.videoWidth || 360);
          canvas.height = Math.round(
            (canvas.width * (video.videoHeight || 640)) / (video.videoWidth || 360)
          );
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.78));
          } else {
            resolve(undefined);
          }
        } catch {
          resolve(undefined);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      video.onerror = () => {
        clearTimeout(timeout);
        URL.revokeObjectURL(url);
        resolve(undefined);
      };
    } catch {
      resolve(undefined);
    }
  });
}

export function SellerVideosTab({
  seller,
  myProducts,
}: {
  seller: Seller;
  myProducts: Product[];
}) {
  const [videos, setVideos] = useState<VideoAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  const activeProducts = myProducts.filter((p) => p.isActive);

  useEffect(() => {
    let active = true;
    fetch(`/api/seller/videos?sellerId=${encodeURIComponent(seller.id)}`, {
      cache: "no-store",
    })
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
  }, [seller.id]);

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      setFeedback({ ok: false, msg: "Please choose an MP4 or WebM video." });
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setFeedback({ ok: false, msg: "Video must be 25 MB or smaller." });
      return;
    }

    if (!thumbnailUrl) {
      const thumb = await captureVideoFirstFrame(file);
      if (thumb) setThumbnailUrl(thumb);
    }

    setUploadProgress(5);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const uploadedUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload/video");
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 95));
          }
        };
        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              ok?: boolean;
              videoUrl?: string;
              error?: string;
            };
            if (xhr.status >= 200 && xhr.status < 300 && parsed.ok && parsed.videoUrl) {
              resolve(parsed.videoUrl);
            } else {
              reject(new Error(parsed.error || "Upload failed"));
            }
          } catch {
            reject(new Error("Upload failed"));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.send(formData);
      });

      setVideoUrl(uploadedUrl);
      setUploadProgress(100);
      setFeedback({ ok: true, msg: "Video uploaded! Now tag 1–3 products and publish." });
    } catch (err) {
      setUploadProgress(null);
      setFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : "Could not upload video.",
      });
    }
  };

  const toggleProductTag = (id: string) => {
    setSelectedProductIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handlePublishVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!title.trim() || !videoUrl.trim() || selectedProductIds.length === 0) {
      setFeedback({
        ok: false,
        msg: "Enter a caption, upload or paste a video URL, and tag 1–3 products.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/seller/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerId: seller.id,
          title: title.trim(),
          videoUrl: videoUrl.trim(),
          thumbnailUrl: thumbnailUrl.trim() || undefined,
          linkedProductIds: selectedProductIds,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        video?: VideoAd;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.video) {
        setFeedback({ ok: false, msg: data.error || "Could not publish video." });
        return;
      }
      setVideos((prev) => [data.video!, ...prev]);
      setTitle("");
      setVideoUrl("");
      setThumbnailUrl("");
      setSelectedProductIds([]);
      setUploadProgress(null);
      setFeedback({
        ok: true,
        msg:
          data.video.status === "approved"
            ? "Video Reel published live to Shop by Video!"
            : "Video Reel submitted for Admin approval!",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (v: VideoAd) => {
    const action = v.status === "paused" ? "activate" : "pause";
    const res = await fetch(`/api/seller/videos/${encodeURIComponent(v.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sellerId: seller.id, action }),
    });
    const data = (await res.json()) as { ok?: boolean; video?: VideoAd };
    if (res.ok && data.ok && data.video) {
      setVideos((prev) => prev.map((x) => (x.id === v.id ? data.video! : x)));
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(
      `/api/seller/videos/${encodeURIComponent(id)}?sellerId=${encodeURIComponent(seller.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setVideos((prev) => prev.filter((x) => x.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
              <Video className="h-4 w-4 text-[#0C831F]" />
              Video Ads / Shoppable Reels
            </h2>
            <p className="text-xs text-[#6B7280]">
              MP4 recommended (9:16 vertical, up to 25 MB / 60s for smooth 4G playback)
              or paste a YouTube Shorts / Direct MP4 URL and tag 1–3 products.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`rounded-lg px-3 py-1.5 ${
                mode === "upload" ? "bg-[#0C831F] text-white" : "text-[#6B7280]"
              }`}
            >
              Upload Video
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`rounded-lg px-3 py-1.5 ${
                mode === "url" ? "bg-[#0C831F] text-white" : "text-[#6B7280]"
              }`}
            >
              YouTube / MP4 URL
            </button>
          </div>
        </div>

        <form onSubmit={handlePublishVideo} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#374151]">
                Caption / Ad Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Class 11 Complete Kit Unboxing"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
              />
            </div>

            {mode === "upload" ? (
              <div>
                <label className="mb-1 block font-bold text-[#374151]">
                  Vertical Video File (MP4/WebM, max 25 MB) *
                </label>
                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#0C831F] bg-[#ECFDF5] px-3 font-extrabold text-[#0C831F] hover:bg-emerald-100">
                  <UploadCloud className="h-4 w-4" />
                  <span>{videoUrl ? "Video Ready ✓ (Change)" : "Choose Video File"}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={(e) => void handleVideoFileChange(e)}
                    className="hidden"
                  />
                </label>
                {uploadProgress !== null && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div
                      className="h-full bg-[#0C831F] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="mb-1 block font-bold text-[#374151]">
                  YouTube Shorts or Direct MP4 URL *
                </label>
                <input
                  type="url"
                  required
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or https://.../video.mp4"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 font-bold text-[#374151] hover:bg-[#F3F4F6]">
              <Film className="h-3.5 w-3.5 text-[#00796B]" />
              {thumbnailUrl ? "Cover Thumbnail Ready ✓" : "Optional Cover Image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const dataUrl = await resizeImageToDataUrl(f, 540);
                    setThumbnailUrl(dataUrl);
                  }
                }}
              />
            </label>
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt="Video cover preview"
                className="h-10 w-7 rounded-md border border-[#E5E7EB] object-cover"
              />
            )}
          </div>

          {/* Tag 1-3 Products */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-[#374151]">
                Tag Products ({selectedProductIds.length}/3 selected) *
              </label>
            </div>
            {activeProducts.length === 0 ? (
              <p className="rounded-xl bg-[#F9FAFB] p-3 text-[#6B7280]">
                Publish at least 1 active product in your Inventory first.
              </p>
            ) : (
              <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-[#E5E7EB] p-2.5 sm:grid-cols-2">
                {activeProducts.map((p) => {
                  const checked = selectedProductIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProductTag(p.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        checked
                          ? "border-[#0C831F] bg-[#ECFDF5]"
                          : "border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]"
                      }`}
                    >
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#111827]">{p.title}</p>
                        <p className="text-[11px] font-extrabold text-[#0C831F]">
                          {formatPrice(p.variants[0]?.price ?? 0)}
                        </p>
                      </div>
                      {checked && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0C831F]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {feedback && (
            <p
              className={`rounded-xl px-3 py-2 font-bold ${
                feedback.ok
                  ? "bg-[#ECFDF5] text-[#0C831F]"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {feedback.msg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || activeProducts.length === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0C831F] px-5 font-extrabold text-white hover:bg-[#096A19] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {submitting ? "Publishing Reel..." : "Publish Video Reel"}
          </button>
        </form>
      </div>

      {/* Seller's Video Ads List */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Your Video Reels ({videos.length})
        </h3>
        {loading ? (
          <p className="text-xs text-[#6B7280]">Loading reels...</p>
        ) : videos.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No video reels uploaded yet. Publish your first product video above!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {videos.map((v) => {
              const ytEmbed =
                v.sourceType === "youtube_shorts"
                  ? getYouTubeEmbedUrl(v.videoUrl, true)
                  : null;
              return (
                <div
                  key={v.id}
                  className="flex gap-3 rounded-2xl border border-[#E5E7EB] p-3 text-xs"
                >
                  <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-black">
                    {v.thumbnailUrl ? (
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        className="h-full w-full object-cover"
                      />
                    ) : ytEmbed ? (
                      <div className="flex h-full w-full items-center justify-center text-white/80">
                        <Play className="h-6 w-6" />
                      </div>
                    ) : (
                      <video
                        src={v.videoUrl}
                        preload="metadata"
                        muted
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 font-extrabold text-[#111827]">
                        {v.title}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          v.status === "approved"
                            ? "bg-[#ECFDF5] text-[#0C831F]"
                            : v.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : v.status === "paused"
                                ? "bg-slate-100 text-slate-600"
                                : "bg-red-50 text-red-600"
                        }`}
                      >
                        {v.status === "approved"
                          ? "Live"
                          : v.status === "pending"
                            ? "Pending Approval"
                            : v.status === "paused"
                              ? "Paused"
                              : "Rejected"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {v.views} views
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MousePointerClick className="h-3.5 w-3.5" /> {v.productClicks} clicks
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(v.status === "approved" || v.status === "paused") && (
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(v)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 font-bold text-[#111827] hover:bg-[#F7F8FA]"
                        >
                          {v.status === "paused" ? (
                            <>
                              <Play className="h-3 w-3" /> Activate
                            </>
                          ) : (
                            <>
                              <Pause className="h-3 w-3" /> Pause
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(v.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-bold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
