export type DeliveryType = "free" | "standard";

export type DeliveryReason =
  | "pincode_193121"
  | "product_free"
  | "above_1299"
  | "standard_80";

export const DEFAULT_DELIVERY_FEE = 80;
export const FREE_DELIVERY_ABOVE = 1299;
export const FREE_DELIVERY_PINCODES = ["193121"] as const;

export interface DeliveryFeeItemInput {
  deliveryType?: DeliveryType | null;
  price?: number;
  quantity?: number;
}

export interface DeliveryFeeConfigInput {
  defaultDeliveryFee?: number | null;
  freeDeliveryAbove?: number | null;
  freeDeliveryThreshold?: number | null;
  freeDeliveryPincodes?: string[] | null;
}

export interface DeliveryFeeResult {
  fee: number;
  reason: DeliveryReason;
  isFree: boolean;
  amountToFreeDelivery: number;
  defaultFee: number;
  freeAbove: number;
  matchedPincode: string | null;
}

export function normalizePincode(pincode?: string | null): string {
  return String(pincode ?? "").trim();
}

export function calculateDeliveryFee(params: {
  items: DeliveryFeeItemInput[];
  subtotal: number;
  pincode?: string | null;
  config?: DeliveryFeeConfigInput | null;
}): DeliveryFeeResult {
  const { items, subtotal, pincode, config } = params;

  const defaultFee =
    typeof config?.defaultDeliveryFee === "number" &&
    Number.isFinite(config.defaultDeliveryFee) &&
    config.defaultDeliveryFee >= 0
      ? Math.round(config.defaultDeliveryFee)
      : DEFAULT_DELIVERY_FEE;

  const freeAboveRaw =
    typeof config?.freeDeliveryAbove === "number" &&
    Number.isFinite(config.freeDeliveryAbove) &&
    config.freeDeliveryAbove >= 0
      ? config.freeDeliveryAbove
      : typeof config?.freeDeliveryThreshold === "number" &&
          Number.isFinite(config.freeDeliveryThreshold) &&
          config.freeDeliveryThreshold >= 0
        ? config.freeDeliveryThreshold
        : FREE_DELIVERY_ABOVE;
  const freeAbove = Math.round(freeAboveRaw);

  const allowedPincodes =
    Array.isArray(config?.freeDeliveryPincodes) &&
    config.freeDeliveryPincodes.length > 0
      ? config.freeDeliveryPincodes.map((p) => normalizePincode(p)).filter(Boolean)
      : [...FREE_DELIVERY_PINCODES];

  const normalizedPin = normalizePincode(pincode);
  if (normalizedPin && allowedPincodes.includes(normalizedPin)) {
    return {
      fee: 0,
      reason: "pincode_193121",
      isFree: true,
      amountToFreeDelivery: 0,
      defaultFee,
      freeAbove,
      matchedPincode: normalizedPin,
    };
  }

  const hasItems = items.length > 0;
  const allItemsFree =
    hasItems && items.every((item) => item.deliveryType === "free");
  if (allItemsFree) {
    return {
      fee: 0,
      reason: "product_free",
      isFree: true,
      amountToFreeDelivery: 0,
      defaultFee,
      freeAbove,
      matchedPincode: null,
    };
  }

  if (subtotal > freeAbove) {
    return {
      fee: 0,
      reason: "above_1299",
      isFree: true,
      amountToFreeDelivery: 0,
      defaultFee,
      freeAbove,
      matchedPincode: null,
    };
  }

  const amountToFreeDelivery = Math.max(0, Math.floor(freeAbove + 1 - subtotal));

  return {
    fee: defaultFee,
    reason: "standard_80",
    isFree: defaultFee === 0,
    amountToFreeDelivery,
    defaultFee,
    freeAbove,
    matchedPincode: null,
  };
}

export function formatDeliveryReasonLabel(reason?: DeliveryReason | string): string {
  switch (reason) {
    case "pincode_193121":
      return "FREE (Pincode 193121)";
    case "product_free":
      return "FREE (Free Delivery Item)";
    case "above_1299":
      return "FREE (Order Above ₹1,299)";
    case "standard_80":
    default:
      return "Standard Delivery";
  }
}
