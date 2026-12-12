import { NextRequest, NextResponse } from "next/server";
import {
  getOwnerAuthConfig,
  OWNER_COOKIE_NAME,
  OWNER_SESSION_TTL_SECONDS,
  safeEqual,
  signOwnerToken,
  verifyOwnerToken,
} from "@/lib/adminSession";

export async function GET(req: NextRequest) {
  const { email, password, secret } = getOwnerAuthConfig();
  if (!email || !password) {
    return NextResponse.json({ authenticated: false, configured: false });
  }
  const token = req.cookies.get(OWNER_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false, configured: true });
  }
  const ok = verifyOwnerToken(token, email, secret);
  return NextResponse.json({
    authenticated: ok,
    configured: true,
    email: ok ? email : undefined,
  });
}

export async function POST(req: NextRequest) {
  const { email: ownerEmail, password: ownerPassword, secret } =
    getOwnerAuthConfig();
  if (!ownerEmail || !ownerPassword) {
    return NextResponse.json(
      { error: "Owner credentials are not configured on the server." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const inputEmail = (body.email || "").trim().toLowerCase();
    const inputPass = body.password || "";

    const emailMatch = safeEqual(inputEmail, ownerEmail);
    const passMatch = safeEqual(inputPass, ownerPassword);

    if (!emailMatch || !passMatch) {
      return NextResponse.json(
        { error: "Access denied. Invalid owner credentials." },
        { status: 401 }
      );
    }

    const exp = Date.now() + OWNER_SESSION_TTL_SECONDS * 1000;
    const token = signOwnerToken(ownerEmail, exp, secret);
    const res = NextResponse.json({ authenticated: true, email: ownerEmail });
    res.cookies.set(OWNER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: OWNER_SESSION_TTL_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(OWNER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
