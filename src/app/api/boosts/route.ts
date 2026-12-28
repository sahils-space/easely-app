import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import { getSupabaseEnv, sbFetch } from "@/lib/videoAds";
import { BoostStatus, FeaturedBoost } from "@/types/store";

export const dynamic = "force-dynamic";

function mapRowToBoost(row: Record<string, unknown>): FeaturedBoost | null {
  const id = String(row.id ?? "");
  if (!id.startsWith("BST-")) return null;
  try {
    const parsed = JSON.parse(String(row.notes ?? "{}")) as Partial<FeaturedBoost>;
    let status: BoostStatus = (parsed.status as BoostStatus) || "pending";
    if (
      status === "live" &&
      parsed.expiresAt &&
      new Date(parsed.expiresAt).getTime() < Date.now()
    ) {
      status = "expired";
    }
    return {
      id,
      sellerId: String(parsed.sellerId || row.seller_id || ""),
      sellerName: String(parsed.sellerName || row.seller_name || "Store"),
      targetType: parsed.targetType === "video" ? "video" : "product",
      targetId: String(parsed.targetId || ""),
      targetTitle: String(parsed.targetTitle || row.product_title || "Item"),
      durationDays: Number(parsed.durationDays ?? 3),
      feeAmount: Number(parsed.feeAmount ?? 49),
      paymentId: parsed.paymentId || undefined,
      status,
      createdAt: String(parsed.createdAt || row.created_at || ""),
      approvedAt: parsed.approvedAt || undefined,
      expiresAt: parsed.expiresAt || undefined,
    };
  } catch {
    return null;
  }
}

function buildBoostDbRow(boost: FeaturedBoost) {
  return {
    id: boost.id,
    product_id: null,
    product_title: boost.targetTitle,
    seller_id: boost.sellerId || null,
    seller_name: boost.sellerName,
    reason: "Wrong Price",
    notes: JSON.stringify(boost),
    reporter_name: "Boost",
    status: boost.status === "live" ? "Actioned" : "Open",
    resolution_note: null,
    created_at: boost.createdAt,
  };
}

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, boosts: [] });
  }

  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  const all = req.nextUrl.searchParams.get("all") === "1" && (await isOwnerRequest(req));

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=like.BST-*&select=*&order=created_at.desc"
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const list = rows
      .map(mapRowToBoost)
      .filter((b): b is FeaturedBoost => Boolean(b))
      .filter((b) => {
        if (all) return true;
        if (sellerId) return b.sellerId === sellerId;
        return b.status === "live";
      });

    return NextResponse.json(
      { ok: true, boosts: list },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: true, boosts: [] });
  }
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      sellerId?: string;
      sellerName?: string;
      targetType?: "product" | "video";
      targetId?: string;
      targetTitle?: string;
      durationDays?: number;
      feeAmount?: number;
      paymentId?: string;
    };

    const sellerId = body.sellerId?.trim();
    const targetId = body.targetId?.trim();
    if (!sellerId || !targetId) {
      return NextResponse.json(
        { ok: false, error: "Seller and target item are required." },
        { status: 400 }
      );
    }

    const boost: FeaturedBoost = {
      id: `BST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      sellerId,
      sellerName: body.sellerName?.trim() || "Store",
      targetType: body.targetType === "video" ? "video" : "product",
      targetId,
      targetTitle: body.targetTitle?.trim() || "Featured Item",
      durationDays: Math.max(1, Number(body.durationDays) || 3),
      feeAmount: Math.max(1, Number(body.feeAmount) || 49),
      paymentId: body.paymentId?.trim() || undefined,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    await sbFetch(env.url, env.serviceKey, "product_reports", {
      method: "POST",
      body: JSON.stringify([buildBoostDbRow(boost)]),
    });

    return NextResponse.json({ ok: true, boost });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json({ ok: false, error: "Owner authorization required" }, { status: 403 });
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      action?: "approve" | "reject";
    };
    const id = body.id?.trim();
    if (!id || !body.action) {
      return NextResponse.json({ ok: false, error: "Boost ID and action required" }, { status: 400 });
    }

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const existing = rows[0] ? mapRowToBoost(rows[0]) : null;
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Boost request not found" }, { status: 404 });
    }

    const now = new Date();
    const updated: FeaturedBoost =
      body.action === "approve"
        ? {
            ...existing,
            status: "live",
            approvedAt: now.toISOString(),
            expiresAt: new Date(
              now.getTime() + existing.durationDays * 24 * 3600 * 1000
            ).toISOString(),
          }
        : {
            ...existing,
            status: "rejected",
          };

    await sbFetch(env.url, env.serviceKey, "product_reports?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([buildBoostDbRow(updated)]),
    });

    return NextResponse.json({ ok: true, boost: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
