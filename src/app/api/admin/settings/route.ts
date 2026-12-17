import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest } from "@/lib/adminSession";
import { DEFAULT_PLATFORM_SETTINGS } from "@/services/storeService";
import { DEFAULT_COD_RULES } from "@/lib/codRules";
import { PlatformSettings } from "@/types/store";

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

export async function GET() {
  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json({
      ok: true,
      settings: DEFAULT_PLATFORM_SETTINGS,
    });
  }

  try {
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?id=eq.CFG-PLATFORM&select=notes"
    );
    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        settings: DEFAULT_PLATFORM_SETTINGS,
      });
    }
    const rows = (await res.json()) as Array<{ notes?: string }>;
    if (!rows[0]?.notes) {
      return NextResponse.json({
        ok: true,
        settings: DEFAULT_PLATFORM_SETTINGS,
      });
    }
    const parsed = JSON.parse(rows[0].notes) as Partial<PlatformSettings>;
    return NextResponse.json({
      ok: true,
      settings: {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...parsed,
        codRules: {
          ...DEFAULT_COD_RULES,
          ...(parsed.codRules ?? {}),
        },
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      settings: DEFAULT_PLATFORM_SETTINGS,
    });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isOwnerRequest(req))) {
    return NextResponse.json(
      { ok: false, error: "Owner authorization required." },
      { status: 403 }
    );
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.json(
      { ok: false, error: "Database not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      settings?: Partial<PlatformSettings>;
    };
    const nextSettings: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...(body.settings ?? {}),
      codRules: {
        ...DEFAULT_COD_RULES,
        ...(body.settings?.codRules ?? {}),
      },
    };

    const dbRow = {
      id: "CFG-PLATFORM",
      product_id: null,
      product_title: "Platform Settings",
      seller_id: null,
      seller_name: "Easely",
      reason: "Misbehavior",
      notes: JSON.stringify(nextSettings),
      reporter_name: "Admin",
      status: "Dismissed",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };

    const res = await sbFetch(
      env.url,
      env.serviceKey,
      "product_reports?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([dbRow]),
      }
    );

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json(
        { ok: false, error: txt || "Failed to save settings" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, settings: nextSettings });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
