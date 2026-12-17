import { NextRequest, NextResponse } from "next/server";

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

function parseEmails(notes?: string | null): string[] {
  if (!notes) return [];
  try {
    const parsed = JSON.parse(notes) as { emails?: string[] };
    return Array.isArray(parsed.emails) ? parsed.emails : [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? "";
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, counts: {}, subscribedProductIds: [] });
  }

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=like.NTF-*&select=id,notes"
    );
    if (!res.ok) {
      return NextResponse.json({ ok: true, counts: {}, subscribedProductIds: [] });
    }
    const rows = (await res.json()) as Array<{ id: string; notes?: string }>;
    const counts: Record<string, number> = {};
    const subscribedProductIds: string[] = [];

    for (const row of rows) {
      const productId = row.id.slice(4);
      const emails = parseEmails(row.notes);
      counts[productId] = emails.length;
      if (email && emails.includes(email)) {
        subscribedProductIds.push(productId);
      }
    }

    return NextResponse.json({ ok: true, counts, subscribedProductIds });
  } catch {
    return NextResponse.json({ ok: true, counts: {}, subscribedProductIds: [] });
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
      email?: string;
    };
    const productId = body.productId?.trim();
    const email = body.email?.trim().toLowerCase();
    if (!productId || !email) {
      return NextResponse.json(
        { ok: false, error: "Product ID and signed-in email are required." },
        { status: 400 }
      );
    }

    const rowId = `NTF-${productId}`;
    const existingRes = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(rowId)}&select=notes`
    );
    let emails: string[] = [];
    if (existingRes.ok) {
      const existingRows = (await existingRes.json()) as Array<{ notes?: string }>;
      emails = parseEmails(existingRows[0]?.notes);
    }

    if (!emails.includes(email)) {
      emails.push(email);
    }

    const dbRow = {
      id: rowId,
      product_id: null,
      product_title: `Notify Me (${productId})`,
      seller_id: null,
      seller_name: "Easely",
      reason: "Misbehavior",
      notes: JSON.stringify({ productId, emails }),
      reporter_name: "Waitlist",
      status: "Open",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };

    const saveRes = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([dbRow]),
      }
    );

    if (!saveRes.ok) {
      const txt = await saveRes.text();
      return NextResponse.json(
        { ok: false, error: txt || "Failed to save notification request" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      productId,
      count: emails.length,
      subscribed: true,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
