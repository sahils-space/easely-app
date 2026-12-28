import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import { getSupabaseEnv, sbFetch } from "@/lib/videoAds";
import { ProductQuestion } from "@/types/store";

export const dynamic = "force-dynamic";

function mapRowToQuestion(row: Record<string, unknown>): ProductQuestion | null {
  const id = String(row.id ?? "");
  if (!id.startsWith("QNA-")) return null;
  try {
    const parsed = JSON.parse(String(row.notes ?? "{}")) as Partial<ProductQuestion>;
    return {
      id,
      productId: String(parsed.productId || row.product_id || ""),
      productTitle: String(parsed.productTitle || row.product_title || "Product"),
      sellerId: String(parsed.sellerId || row.seller_id || ""),
      customerEmail: String(parsed.customerEmail || ""),
      customerName: String(parsed.customerName || row.reporter_name || "Shopper"),
      question: String(parsed.question || ""),
      answer: parsed.answer || undefined,
      answeredBy: parsed.answeredBy || undefined,
      answeredAt: parsed.answeredAt || undefined,
      createdAt: String(parsed.createdAt || row.created_at || ""),
    };
  } catch {
    return null;
  }
}

function buildQuestionDbRow(q: ProductQuestion) {
  return {
    id: q.id,
    product_id: null,
    product_title: q.productTitle,
    seller_id: q.sellerId || null,
    seller_name: q.answeredBy || "Store",
    reason: "Misbehavior",
    notes: JSON.stringify(q),
    reporter_name: q.customerName,
    status: q.answer ? "Actioned" : "Open",
    resolution_note: q.answer ?? null,
    created_at: q.createdAt,
  };
}

export async function GET(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, questions: [] });
  }

  const productId = req.nextUrl.searchParams.get("productId")?.trim();
  const sellerId = req.nextUrl.searchParams.get("sellerId")?.trim();
  const all = req.nextUrl.searchParams.get("all") === "1";

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=like.QNA-*&select=*&order=created_at.desc"
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const list = rows
      .map(mapRowToQuestion)
      .filter((q): q is ProductQuestion => Boolean(q))
      .filter((q) => {
        if (productId) return q.productId === productId;
        if (sellerId) return q.sellerId === sellerId;
        return all;
      })
      .map((q) => ({
        ...q,
        customerEmail: "", // Do not leak shopper email in public Q&A responses
      }));

    return NextResponse.json(
      { ok: true, questions: list },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ ok: true, questions: [] });
  }
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      productId?: string;
      productTitle?: string;
      sellerId?: string;
      customerEmail?: string;
      customerName?: string;
      question?: string;
    };

    const productId = body.productId?.trim();
    const customerEmail = body.customerEmail?.trim().toLowerCase();
    const question = body.question?.trim();

    if (!productId || !customerEmail || !question) {
      return NextResponse.json(
        { ok: false, error: "Signed-in user and question text are required." },
        { status: 400 }
      );
    }

    const item: ProductQuestion = {
      id: `QNA-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      productId,
      productTitle: body.productTitle?.trim() || "Product",
      sellerId: body.sellerId?.trim() || "",
      customerEmail,
      customerName: body.customerName?.trim() || "Shopper",
      question: question.slice(0, 300),
      createdAt: new Date().toISOString(),
    };

    await sbFetch(env.url, env.serviceKey, "product_reports", {
      method: "POST",
      body: JSON.stringify([buildQuestionDbRow(item)]),
    });

    return NextResponse.json({
      ok: true,
      question: { ...item, customerEmail: "" },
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
      sellerId?: string;
      answeredBy?: string;
      answer?: string;
    };
    const id = body.id?.trim();
    const answer = body.answer?.trim();
    if (!id || !answer) {
      return NextResponse.json({ ok: false, error: "Answer text required." }, { status: 400 });
    }

    const isOwner = await isOwnerRequest(req);
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=*`
    );
    const rows = res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
    const existing = rows[0] ? mapRowToQuestion(rows[0]) : null;
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Question not found" }, { status: 404 });
    }

    if (!isOwner && (!body.sellerId || existing.sellerId !== body.sellerId)) {
      return NextResponse.json({ ok: false, error: "Not authorized" }, { status: 403 });
    }

    const updated: ProductQuestion = {
      ...existing,
      answer: answer.slice(0, 500),
      answeredBy: body.answeredBy?.trim() || "Official Seller",
      answeredAt: new Date().toISOString(),
    };

    await sbFetch(env.url, env.serviceKey, "product_reports?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([buildQuestionDbRow(updated)]),
    });

    return NextResponse.json({
      ok: true,
      question: { ...updated, customerEmail: "" },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json({ ok: false, error: "Owner authorization required" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id")?.trim();
  const env = getSupabaseEnv();
  if (!env || !id) {
    return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });
  }

  await sbFetch(
    env.url,
    env.serviceKey,
    `product_reports?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );

  return NextResponse.json({ ok: true });
}
