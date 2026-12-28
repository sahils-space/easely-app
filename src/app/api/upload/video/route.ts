import { NextRequest, NextResponse } from "next/server";
import { uploadVideoBuffer } from "@/lib/videoStorage";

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

    const result = await uploadVideoBuffer({
      bytes,
      filename,
      mimeType: file.type,
    });

    return NextResponse.json({
      ok: true,
      videoUrl: result.videoUrl,
      provider: result.provider,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to upload video." },
      { status: 500 }
    );
  }
}
