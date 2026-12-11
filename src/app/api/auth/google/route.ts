import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json(
      { enabled: false, error: "Supabase Auth is not configured." },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(req.url);
  const next = searchParams.get("next") || "/account";
  const origin = req.headers.get("origin") || new URL(req.url).origin;

  try {
    const settingsRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      cache: "no-store",
    });
    const settings = (await settingsRes.json().catch(() => ({}))) as {
      external?: { google?: boolean };
    };

    if (!settings.external?.google) {
      return NextResponse.json({
        enabled: false,
        error:
          "Google OAuth is not enabled yet in Supabase (Authentication -> Providers -> Google). You can sign in right now using Email OTP below.",
      });
    }

    const redirectTo = encodeURIComponent(`${origin}/auth/callback?next=${encodeURIComponent(next)}`);
    return NextResponse.json({
      enabled: true,
      url: `${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${redirectTo}`,
    });
  } catch {
    return NextResponse.json(
      { enabled: false, error: "Could not check Google Sign-In status." },
      { status: 500 }
    );
  }
}
