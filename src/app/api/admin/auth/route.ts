import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "easely_owner_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getAuthConfig() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "easely_dev_owner_secret";
  return { email, password, secret };
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(email: string, exp: number, secret: string): string {
  const payload = `${email}|${exp}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

function verifyToken(token: string, expectedEmail: string, secret: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 3) return false;
    const [email, expStr, sig] = parts;
    const exp = Number(expStr);
    if (!email || !Number.isFinite(exp) || Date.now() > exp) return false;
    if (!safeEqual(email.toLowerCase(), expectedEmail)) return false;

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${email}|${expStr}`)
      .digest("hex");
    return safeEqual(sig, expectedSig);
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const { email, password, secret } = getAuthConfig();
  if (!email || !password) {
    return NextResponse.json({ authenticated: false, configured: false });
  }
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false, configured: true });
  }
  const ok = verifyToken(token, email, secret);
  return NextResponse.json({
    authenticated: ok,
    configured: true,
    email: ok ? email : undefined,
  });
}

export async function POST(req: NextRequest) {
  const { email: ownerEmail, password: ownerPassword, secret } = getAuthConfig();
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

    const exp = Date.now() + SESSION_TTL_SECONDS * 1000;
    const token = signToken(ownerEmail, exp, secret);
    const res = NextResponse.json({ authenticated: true, email: ownerEmail });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
