import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please attach a video file." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Only MP4 or WebM videos are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Video must be 25 MB or smaller." },
        { status: 400 }
      );
    }

    const ext = file.type === "video/webm" ? "webm" : "mp4";
    const filename = `reel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (sbUrl && serviceKey) {
      try {
        // Ensure public bucket exists (ignore 409 already exists)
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
              "Content-Type": file.type,
              "x-upsert": "true",
            },
            body: bytes,
          }
        );

        if (uploadRes.ok) {
          return NextResponse.json({
            ok: true,
            videoUrl: `${sbUrl}/storage/v1/object/public/video-ads/${filename}`,
          });
        }
      } catch {
        // Fall back to local public/uploads/videos below
      }
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), bytes);

    return NextResponse.json({
      ok: true,
      videoUrl: `/uploads/videos/${filename}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to upload video." },
      { status: 500 }
    );
  }
}
