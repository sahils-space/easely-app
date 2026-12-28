import { NextRequest, NextResponse } from "next/server";
import { getSupabaseEnv, sbFetch } from "@/lib/videoAds";
import { isVapidConfigured, pushSubId } from "@/lib/webPush";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const env = getSupabaseEnv();
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null;

  if (!email || !env) {
    return NextResponse.json({
      ok: true,
      subscribed: false,
      vapidConfigured: isVapidConfigured(),
      vapidPublicKey,
    });
  }

  try {
    const id = pushSubId(email);
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=id`
    );
    const rows = res.ok ? ((await res.json()) as Array<{ id: string }>) : [];
    return NextResponse.json(
      {
        ok: true,
        subscribed: rows.length > 0,
        vapidConfigured: isVapidConfigured(),
        vapidPublicKey,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({
      ok: true,
      subscribed: false,
      vapidConfigured: isVapidConfigured(),
      vapidPublicKey,
    });
  }
}

export async function POST(req: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({ ok: true, subscribed: false });
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      subscription?: unknown;
    };
    const email = body.email?.trim().toLowerCase();
    if (!email || !body.subscription) {
      return NextResponse.json(
        { ok: false, error: "Email and push subscription required" },
        { status: 400 }
      );
    }

    const dbRow = {
      id: pushSubId(email),
      product_id: null,
      product_title: "Web Push Subscription",
      seller_id: null,
      seller_name: "Easely",
      reason: "Misbehavior",
      notes: JSON.stringify(body.subscription),
      reporter_name: email,
      status: "Actioned",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };

    await sbFetch(env.url, env.serviceKey, "product_reports?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([dbRow]),
    });

    return NextResponse.json({ ok: true, subscribed: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const env = getSupabaseEnv();
  if (!env || !email) {
    return NextResponse.json({ ok: true });
  }

  await sbFetch(
    env.url,
    env.serviceKey,
    `product_reports?id=eq.${encodeURIComponent(pushSubId(email))}`,
    { method: "DELETE" }
  );

  return NextResponse.json({ ok: true, subscribed: false });
}
