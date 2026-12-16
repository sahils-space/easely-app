import type { CategorySlug, Coupon } from "@/types/store";

const COUPON_META_MARKER = "\n__META__:";

interface CouponMeta {
  sellerId?: string;
  categorySlug?: CategorySlug;
  maxUses?: number;
  usedCount?: number;
  expiresAt?: string;
}

export function encodeCouponDescription(coupon: Coupon): string {
  const cleanDesc = String(coupon.description || "").split(COUPON_META_MARKER)[0].trim();
  const meta: CouponMeta = {};
  if (coupon.sellerId) meta.sellerId = coupon.sellerId;
  if (coupon.categorySlug) meta.categorySlug = coupon.categorySlug;
  if (coupon.maxUses !== undefined) meta.maxUses = coupon.maxUses;
  if (coupon.usedCount !== undefined) meta.usedCount = coupon.usedCount;
  if (coupon.expiresAt) meta.expiresAt = coupon.expiresAt;
  if (Object.keys(meta).length === 0) return cleanDesc;
  return `${cleanDesc}${COUPON_META_MARKER}${JSON.stringify(meta)}`;
}

export function decodeCouponDescription(rawDesc: unknown): {
  description: string;
  meta: CouponMeta;
} {
  const str = String(rawDesc ?? "");
  const idx = str.indexOf(COUPON_META_MARKER);
  if (idx === -1) return { description: str, meta: {} };
  const description = str.slice(0, idx).trim();
  try {
    const meta = JSON.parse(str.slice(idx + COUPON_META_MARKER.length)) as CouponMeta;
    return { description, meta: meta && typeof meta === "object" ? meta : {} };
  } catch {
    return { description, meta: {} };
  }
}

export function mapDbCouponToClient(row: Record<string, unknown>): Coupon {
  const { description, meta } = decodeCouponDescription(row.description);
  return {
    id: String(row.id ?? ""),
    code: String(row.code ?? "").toUpperCase(),
    description,
    discountType: row.discount_type === "percent" ? "percent" : "flat",
    discountValue: Number(row.discount_value ?? 0),
    minOrder: Number(row.min_order ?? 0),
    maxDiscount:
      row.max_discount !== null && row.max_discount !== undefined
        ? Number(row.max_discount)
        : undefined,
    isActive: Boolean(row.is_active),
    sellerId: meta.sellerId,
    categorySlug: meta.categorySlug,
    maxUses: meta.maxUses,
    usedCount: meta.usedCount,
    expiresAt: meta.expiresAt,
  };
}

export function mapClientCouponToDb(c: Coupon): Record<string, unknown> {
  return {
    id: c.id,
    code: c.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""),
    description: encodeCouponDescription(c),
    discount_type: c.discountType,
    discount_value: c.discountValue,
    min_order: c.minOrder ?? 0,
    max_discount: c.maxDiscount ?? null,
    is_active: c.isActive,
  };
}

export interface CartValidationLine {
  sellerId: string;
  categorySlug: string;
  price: number;
  quantity: number;
}

export function validateCouponForItems(
  coupon: Coupon | undefined,
  items: CartValidationLine[]
): {
  ok: boolean;
  discountAmount: number;
  message: string;
} {
  if (!coupon || !coupon.isActive) {
    return { ok: false, discountAmount: 0, message: "Invalid or inactive coupon code." };
  }
  if (coupon.expiresAt) {
    const today = new Date().toISOString().slice(0, 10);
    if (coupon.expiresAt < today) {
      return { ok: false, discountAmount: 0, message: `Coupon ${coupon.code} has expired.` };
    }
  }
  if (coupon.maxUses && (coupon.usedCount ?? 0) >= coupon.maxUses) {
    return { ok: false, discountAmount: 0, message: `Coupon ${coupon.code} usage limit reached.` };
  }

  let eligibleSubtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  if (coupon.sellerId) {
    eligibleSubtotal = items
      .filter((i) => i.sellerId === coupon.sellerId)
      .reduce((s, i) => s + i.price * i.quantity, 0);
    if (eligibleSubtotal <= 0) {
      return {
        ok: false,
        discountAmount: 0,
        message: `${coupon.code} is valid only on that seller's items in your cart.`,
      };
    }
  } else if (coupon.categorySlug) {
    eligibleSubtotal = items
      .filter((i) => i.categorySlug === coupon.categorySlug)
      .reduce((s, i) => s + i.price * i.quantity, 0);
    if (eligibleSubtotal <= 0) {
      return {
        ok: false,
        discountAmount: 0,
        message: `${coupon.code} applies only to ${coupon.categorySlug} items.`,
      };
    }
  }

  if (eligibleSubtotal < coupon.minOrder) {
    return {
      ok: false,
      discountAmount: 0,
      message: `Minimum order of ₹${coupon.minOrder} required on eligible items for ${coupon.code}.`,
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === "flat") {
    discountAmount = coupon.discountValue;
  } else {
    const raw = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
    discountAmount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
  }
  discountAmount = Math.min(discountAmount, eligibleSubtotal);

  return {
    ok: true,
    discountAmount,
    message: `Coupon ${coupon.code} applied! You save ₹${discountAmount}.`,
  };
}
