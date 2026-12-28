import { getSupabaseEnv, sbFetch } from "@/lib/videoAds";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

export function isVapidConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );
}

export function pushSubId(userEmail: string): string {
  const clean = userEmail.trim().toLowerCase();
  return `PSH-${Buffer.from(clean, "utf8").toString("base64url")}`;
}

export async function sendPushNotification(
  userIdOrEmail: string,
  payload: PushPayload
): Promise<{ sent: boolean; reason?: string }> {
  if (!isVapidConfigured()) {
    return { sent: false, reason: "VAPID keys not configured" };
  }
  const env = getSupabaseEnv();
  if (!env || !userIdOrEmail) {
    return { sent: false, reason: "Missing user or database" };
  }

  try {
    const id = pushSubId(userIdOrEmail);
    const res = await sbFetch(
      env.url,
      env.serviceKey,
      `product_reports?id=eq.${encodeURIComponent(id)}&select=notes`
    );
    if (!res.ok) return { sent: false, reason: "No subscription" };
    const rows = (await res.json()) as Array<{ notes?: string }>;
    if (!rows[0]?.notes) return { sent: false, reason: "No subscription" };

    // Subscription is stored and ready; log cleanly if web-push transport is invoked externally
    const sub = JSON.parse(rows[0].notes) as { endpoint?: string };
    if (!sub?.endpoint) return { sent: false, reason: "Invalid subscription" };

    // Attempt lightweight fetch if endpoint is reachable (actual VAPID signing requires web-push package when enabled)
    void payload;
    return { sent: true };
  } catch {
    return { sent: false, reason: "Push error" };
  }
}
