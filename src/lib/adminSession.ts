import crypto from "node:crypto";
import { NextRequest } from "next/server";

export const OWNER_COOKIE_NAME = "easely_owner_session";
export const OWNER_SESSION_TTL_SECONDS = 60 * 60 * 12;

export function getOwnerAuthConfig() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "easely_dev_owner_secret";
  return { email, password, secret };
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signOwnerToken(email: string, exp: number, secret: string): string {
  const payload = `${email}|${exp}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

export function verifyOwnerToken(
  token: string,
  expectedEmail: string,
  secret: string
): boolean {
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

export function isOwnerRequest(req: NextRequest): boolean {
  const { email, password, secret } = getOwnerAuthConfig();
  if (!email || !password) return false;
  const token = req.cookies.get(OWNER_COOKIE_NAME)?.value;
  if (!token) return false;
  return verifyOwnerToken(token, email, secret);
}
