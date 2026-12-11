import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { email, token } = (await req.json()) as {
      email?: string;
      token?: string;
    };
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanToken = (token || "").trim();

    if (!cleanEmail || !cleanToken) {
      return NextResponse.json(
        { error: "Email and 6-digit OTP code are required." },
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

    let lastError = "Invalid or expired OTP code.";
    for (const type of ["email", "magiclink", "signup"] as const) {
      const res = await fetch(`${supabaseUrl}/auth/v1/verify`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          token: cleanToken,
          type,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        access_token?: string;
        user?: {
          id: string;
          email?: string;
          user_metadata?: { full_name?: string; name?: string };
        };
        msg?: string;
        error_description?: string;
      };

      if (res.ok && data.user) {
        const displayName =
          data.user.user_metadata?.full_name ||
          data.user.user_metadata?.name ||
          cleanEmail.split("@")[0];
        return NextResponse.json({
          ok: true,
          user: {
            id: data.user.id,
            email: data.user.email || cleanEmail,
            name: displayName,
          },
        });
      }
      lastError = data.msg || data.error_description || lastError;
    }

    return NextResponse.json({ error: lastError }, { status: 401 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
