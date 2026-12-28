import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sendPushNotification } from "@/lib/webPush";
import { ComplaintIssueType, ComplaintStatus, OrderComplaint } from "@/types/store";

export const dynamic = "force-dynamic";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch(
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

function mapRowToComplaint(r: Record<string, unknown>): OrderComplaint | null {
  const id = String(r.id ?? "");
  if (!id.startsWith("CMP-")) return null;
  let parsed: {
    orderId?: string;
    customerEmail?: string;
    message?: string;
    imageUrl?: string;
    issueType?: ComplaintIssueType;
  } = {};
  try {
    parsed = JSON.parse(String(r.notes ?? "{}")) as typeof parsed;
  } catch {
    parsed = { message: String(r.notes ?? "") };
  }

  const rawStatus = String(r.status ?? "Open");
  const status: ComplaintStatus =
    rawStatus === "Under Review"
      ? "In Review"
      : rawStatus === "Actioned" || rawStatus === "Dismissed"
        ? "Resolved"
        : "Open";

  return {
    id,
    orderId: String(parsed.orderId || r.product_id || ""),
    sellerId: String(r.seller_id ?? ""),
    sellerName: String(r.seller_name ?? "Store"),
    customerEmail: String(parsed.customerEmail ?? ""),
    customerName: String(r.reporter_name ?? "Customer"),
    issueType: parsed.issueType ?? "Other",
    message: String(parsed.message ?? ""),
    imageUrl: parsed.imageUrl,
    status,
    reply: r.resolution_note ? String(r.resolution_note) : undefined,
    createdAt: String(r.created_at ?? ""),
  };
}

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) return NextResponse.json({ ok: false, complaints: [] });

  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();

  const res = await sbFetch(
    env.url,
    env.serviceKey,
    "product_reports?id=like.CMP-*&order=created_at.desc"
  );
  if (!res.ok) return NextResponse.json({ ok: false, complaints: [] }, { status: 500 });

  const rows = (await res.json()) as Array<Record<string, unknown>>;
  let complaints = rows
    .map(mapRowToComplaint)
    .filter((c): c is OrderComplaint => Boolean(c));

  if (email) {
    complaints = complaints.filter((c) => c.customerEmail.toLowerCase() === email);
  }
  if (sellerId) {
    complaints = complaints.filter((c) => c.sellerId === sellerId);
  }

  return NextResponse.json(
    { ok: true, complaints },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit({
    key: `complaints:${getClientIp(req)}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many submissions. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      orderId?: string;
      sellerId?: string;
      sellerName?: string;
      customerEmail?: string;
      customerName?: string;
      issueType?: ComplaintIssueType;
      message?: string;
      imageUrl?: string;
    };

    const orderId = body.orderId?.trim();
    const message = body.message?.trim();
    if (!orderId || !message) {
      return NextResponse.json(
        { ok: false, error: "Order ID and complaint message are required." },
        { status: 400 }
      );
    }

    const id = `CMP-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`;
    const dbRow = {
      id,
      product_id: null,
      product_title: `Order ${orderId} (${body.issueType ?? "Other"})`,
      seller_id: body.sellerId || null,
      seller_name: body.sellerName || "Easely Store",
      reason:
        body.issueType === "Damaged"
          ? "Damaged/Expired"
          : body.issueType === "Wrong Item"
            ? "Fake/Counterfeit"
            : body.issueType === "Refund"
              ? "Wrong Price"
              : "Misbehavior",
      notes: JSON.stringify({
        orderId,
        customerEmail: (body.customerEmail || "").toLowerCase(),
        issueType: body.issueType || "Other",
        message,
        ...(body.imageUrl ? { imageUrl: body.imageUrl } : {}),
      }),
      reporter_name: body.customerName || "Customer",
      status: "Open",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };

    const res = await sbFetch(env.url, env.serviceKey, "product_reports", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([dbRow]),
    });

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json({ ok: false, error: txt || "Failed to submit" }, { status: 500 });
    }

    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return NextResponse.json({
      ok: true,
      complaint: rows[0] ? mapRowToComplaint(rows[0]) : null,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      status?: ComplaintStatus;
      reply?: string;
    };
    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: "Complaint ID required" }, { status: 400 });
    }

    const dbStatus =
      body.status === "In Review"
        ? "Under Review"
        : body.status === "Resolved"
          ? "Actioned"
          : "Open";

    const patch: Record<string, unknown> = { status: dbStatus };
    if (body.reply !== undefined) patch.resolution_note = body.reply.trim();

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(patch),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ ok: false, error: "Failed to update complaint" }, { status: 500 });
    }

    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const mapped = rows[0] ? mapRowToComplaint(rows[0]) : null;
    if (mapped && body.reply && mapped.customerEmail) {
      void sendPushNotification(mapped.customerEmail, {
        title: `Update on Complaint ${mapped.id}`,
        body: body.reply.trim().slice(0, 100),
        url: "/account",
      });
    }
    return NextResponse.json({
      ok: true,
      complaint: mapped,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
