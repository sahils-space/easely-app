const REF_STORAGE_KEY = "easely_ref_source_v1";

export function sanitizeReferralCode(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
  return cleaned || undefined;
}

export function captureReferralFromSearch(search: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URLSearchParams(search);
    const raw = params.get("ref") || params.get("utm_source");
    const clean = sanitizeReferralCode(raw);
    if (clean) {
      localStorage.setItem(REF_STORAGE_KEY, clean);
      return clean;
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

export function getStoredReferral(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem(REF_STORAGE_KEY);
    return sanitizeReferralCode(raw);
  } catch {
    return undefined;
  }
}
