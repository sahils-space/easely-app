import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit({
    key: `otp:${getClientIp(req)}`,
    limit: 6,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many OTP requests. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }
  try {
    const { email, redirectTo } = (await req.json()) as {
      email?: string;
      redirectTo?: string;
    };
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !anonKey) {
      return NextResponse.json(
        { error: "Supabase Auth is not configured on the server." },
        { status: 500 }
      );
    }

    const origin =
      req.headers.get("origin") ||
      (redirectTo ? new URL(redirectTo).origin : "https://www.easely.store");
    const emailRedirectTo = redirectTo || `${origin}/auth/callback`;

    const res = await fetch(`${supabaseUrl}/auth/v1/otp`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: cleanEmail,
        create_user: true,
        options: { emailRedirectTo },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      msg?: string;
      error_description?: string;
      message?: string;
    };

    if (!res.ok) {
      const msg =
        data.msg ||
        data.error_description ||
        data.message ||
        "Could not send OTP. Please try again.";
      return NextResponse.json({ error: msg }, { status: res.status });
    }

    return NextResponse.json({
      ok: true,
      email: cleanEmail,
      message: `OTP & sign-in link sent to ${cleanEmail}. Check your inbox (and spam folder).`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send OTP" },
      { status: 500 }
    );
  }
}
