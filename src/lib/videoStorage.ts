import { mkdir, writeFile } from "fs/promises";
import path from "path";

export type VideoStorageProvider =
  | "cloudinary"
  | "s3_r2"
  | "supabase"
  | "local";

export interface VideoUploadResult {
  videoUrl: string;
  provider: VideoStorageProvider;
}

export async function uploadVideoBuffer(params: {
  bytes: Buffer;
  filename: string;
  mimeType: string;
}): Promise<VideoUploadResult> {
  const { bytes, filename, mimeType } = params;

  // 1. Cloudinary (when CLOUDINARY_CLOUD_NAME + CLOUDINARY_UPLOAD_PRESET are set)
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (cloudName && uploadPreset) {
    try {
      const form = new FormData();
      form.append(
        "file",
        new Blob([new Uint8Array(bytes)], { type: mimeType }),
        filename
      );
      form.append("upload_preset", uploadPreset);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/video/upload`,
        { method: "POST", body: form }
      );
      if (res.ok) {
        const data = (await res.json()) as { secure_url?: string };
        if (data.secure_url) {
          return { videoUrl: data.secure_url, provider: "cloudinary" };
        }
      }
    } catch {
      // Fall through to next storage adapter
    }
  }

  // 2. S3 / Cloudflare R2 (when S3_PUBLIC_URL + S3_BUCKET + S3_UPLOAD_URL are configured)
  const s3PublicUrl = process.env.S3_PUBLIC_URL;
  const s3UploadEndpoint = process.env.S3_ENDPOINT;
  const s3Bucket = process.env.S3_BUCKET;
  const s3AccessKey = process.env.S3_ACCESS_KEY_ID;
  if (s3PublicUrl && s3UploadEndpoint && s3Bucket && s3AccessKey) {
    try {
      const targetUrl = `${s3UploadEndpoint.replace(/\/$/, "")}/${s3Bucket}/${filename}`;
      const res = await fetch(targetUrl, {
        method: "PUT",
        headers: {
          "Content-Type": mimeType,
          Authorization: `Bearer ${process.env.S3_SECRET_ACCESS_KEY || ""}`,
        },
        body: new Uint8Array(bytes),
      });
      if (res.ok) {
        return {
          videoUrl: `${s3PublicUrl.replace(/\/$/, "")}/${filename}`,
          provider: "s3_r2",
        };
      }
    } catch {
      // Fall through to Supabase Storage / local fallback
    }
  }

  // 3. Supabase Storage public bucket ("video-ads")
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (sbUrl && serviceKey) {
    try {
      await fetch(`${sbUrl}/storage/v1/bucket`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: "video-ads",
          name: "video-ads",
          public: true,
        }),
      }).catch(() => undefined);

      const uploadRes = await fetch(
        `${sbUrl}/storage/v1/object/video-ads/${filename}`,
        {
          method: "POST",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": mimeType,
            "x-upsert": "true",
          },
          body: new Uint8Array(bytes),
        }
      );

      if (uploadRes.ok) {
        return {
          videoUrl: `${sbUrl}/storage/v1/object/public/video-ads/${filename}`,
          provider: "supabase",
        };
      }
    } catch {
      // Fall back to local public/uploads/videos
    }
  }

  // 4. Local public/uploads/videos fallback
  const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), bytes);

  return {
    videoUrl: `/uploads/videos/${filename}`,
    provider: "local",
  };
}
