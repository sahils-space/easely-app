import { NextRequest, NextResponse } from "next/server";
import { ProductReview } from "@/types/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      productId?: string;
      authorName?: string;
      rating?: number;
      title?: string;
      comment?: string;
    };

    const productId = body.productId?.trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const comment = body.comment?.trim();

    if (!productId || !comment) {
      return NextResponse.json(
        { ok: false, error: "Product ID and review comment are required." },
        { status: 400 }
      );
    }

    const prodRes = await fetch(
      `${url}/rest/v1/products?id=eq.${encodeURIComponent(productId)}&select=id,reviews,rating,review_count`,
      {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        cache: "no-store",
      }
    );
    const rows = (await prodRes.json()) as Array<{
      id: string;
      reviews?: ProductReview[];
      rating?: number;
      review_count?: number;
    }>;
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }

    const prevReviews = Array.isArray(existing.reviews) ? existing.reviews : [];
    const newReview: ProductReview = {
      id: `REV-${Date.now()}`,
      authorName: body.authorName?.trim() || "Verified Buyer",
      rating,
      title: body.title?.trim() || `${rating}★ Verified Review`,
      comment,
      verifiedPurchase: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const nextReviews = [newReview, ...prevReviews];
    const nextCount = Math.max(nextReviews.length, (existing.review_count ?? 0) + 1);
    const avg =
      nextReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
      nextReviews.length;
    const nextRating = Math.round(avg * 10) / 10;

    await fetch(`${url}/rest/v1/products?id=eq.${encodeURIComponent(productId)}`, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reviews: nextReviews,
        rating: nextRating,
        review_count: nextCount,
      }),
    });

    return NextResponse.json({
      ok: true,
      review: newReview,
      rating: nextRating,
      reviewCount: nextCount,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid review request" }, { status: 400 });
  }
}
