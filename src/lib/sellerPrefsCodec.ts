import type { Seller } from "@/types/store";

const PREFS_PREFIX = "__EASELY_PREFS__:";

const EXTENDED_KEYS: Array<keyof Seller> = [
  "logoUrl",
  "bannerUrl",
  "bio",
  "pickupAddress",
  "isPaused",
  "dispatchTime",
  "upiId",
  "bankAccount",
  "ifscCode",
  "orderNotificationEmail",
  "payoutDetails",
  "customShippingFee",
  "pinnedToHomepage",
  "adminNotes",
  "shopAccentColor",
  "pinnedProductIds",
  "shopAnnouncement",
  "shopAnnouncementEnabled",
  "dispatchCutoffTime",
  "pauseMessage",
  "defaultReturnPolicy",
  "gstin",
  "invoiceThankYouNote",
];

export function decodeSellerWarnings(rawWarnings: unknown): {
  warnings: string[];
  prefs: Partial<Seller>;
} {
  const arr = Array.isArray(rawWarnings)
    ? rawWarnings.map((w) => String(w ?? ""))
    : [];
  const warnings: string[] = [];
  let prefs: Partial<Seller> = {};

  for (const item of arr) {
    if (item.startsWith(PREFS_PREFIX)) {
      try {
        const parsed = JSON.parse(item.slice(PREFS_PREFIX.length)) as Partial<Seller>;
        if (parsed && typeof parsed === "object") {
          prefs = { ...prefs, ...parsed };
        }
      } catch {
        // ignore malformed prefs entry
      }
    } else if (item.trim()) {
      warnings.push(item);
    }
  }

  return { warnings, prefs };
}

export function encodeSellerWarnings(
  warnings: string[],
  sellerOrPatch: Partial<Seller>
): string[] {
  const cleanWarnings = (warnings ?? []).filter(
    (w) => typeof w === "string" && !w.startsWith(PREFS_PREFIX)
  );
  const prefs: Record<string, unknown> = {};
  for (const key of EXTENDED_KEYS) {
    const val = sellerOrPatch[key];
    if (val !== undefined) {
      prefs[key] = val;
    }
  }
  if (Object.keys(prefs).length === 0) {
    return cleanWarnings;
  }
  return [...cleanWarnings, `${PREFS_PREFIX}${JSON.stringify(prefs)}`];
}

export function mapDbSellerToClient(s: Record<string, unknown>): Seller {
  const { warnings, prefs } = decodeSellerWarnings(s.warnings);
  return {
    ...(prefs as Partial<Seller>),
    id: String(s.id ?? ""),
    storeName: String(s.store_name ?? ""),
    ownerName: String(s.owner_name ?? ""),
    phone: String(s.phone ?? ""),
    email: String(s.email ?? ""),
    district: String(s.district ?? ""),
    pincode: String(s.pincode ?? ""),
    primaryCategory: (s.primary_category as Seller["primaryCategory"]) ?? "groceries",
    status: (s.status as Seller["status"]) ?? "pending",
    isOfficialVerified: Boolean(s.is_official_verified),
    registrationFeePaid: Boolean(s.registration_fee_paid),
    registrationFeeAmount: Number(s.registration_fee_amount ?? 99),
    feePaymentMethod: (s.fee_payment_method as Seller["feePaymentMethod"]) ?? undefined,
    feeTransactionRef: (s.fee_transaction_ref as string) ?? undefined,
    feePaidAt: (s.fee_paid_at as string) ?? undefined,
    blockReason: (s.block_reason as string) ?? undefined,
    warnings,
    customCommissionPct:
      s.custom_commission_pct !== null && s.custom_commission_pct !== undefined
        ? Number(s.custom_commission_pct)
        : undefined,
    rating: Number(s.rating ?? 4.5),
    fulfillmentRate: Number(s.fulfillment_rate ?? 100),
    joinedAt: String(s.joined_at ?? ""),
  };
}
