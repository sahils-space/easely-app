import { normalizePincode } from "@/lib/deliveryFee";

export type CodMode = "all" | "trusted_only";

export interface CodRules {
  mode: CodMode;
  trustedPincodes: string[];
  maxCodAmount: number | null;
  codHandlingFee: number;
}

export const DEFAULT_COD_RULES: CodRules = {
  mode: "all",
  trustedPincodes: ["193121"],
  maxCodAmount: null,
  codHandlingFee: 0,
};

export interface CodEligibilityResult {
  eligible: boolean;
  reason: string | null;
  handlingFee: number;
}

export function evaluateCodEligibility(params: {
  pincode?: string | null;
  orderTotal: number;
  rules?: Partial<CodRules> | null;
}): CodEligibilityResult {
  const mode: CodMode = params.rules?.mode === "trusted_only" ? "trusted_only" : "all";
  const trustedPincodes =
    Array.isArray(params.rules?.trustedPincodes) && params.rules.trustedPincodes.length > 0
      ? params.rules.trustedPincodes.map((p) => normalizePincode(p)).filter(Boolean)
      : [...DEFAULT_COD_RULES.trustedPincodes];
  const maxCodAmount =
    typeof params.rules?.maxCodAmount === "number" &&
    Number.isFinite(params.rules.maxCodAmount) &&
    params.rules.maxCodAmount > 0
      ? Math.round(params.rules.maxCodAmount)
      : null;
  const handlingFee =
    typeof params.rules?.codHandlingFee === "number" &&
    Number.isFinite(params.rules.codHandlingFee) &&
    params.rules.codHandlingFee >= 0
      ? Math.round(params.rules.codHandlingFee)
      : 0;

  const pin = normalizePincode(params.pincode);

  if (mode === "trusted_only" && pin && !trustedPincodes.includes(pin)) {
    return {
      eligible: false,
      reason: "Prepaid Only for this pincode",
      handlingFee: 0,
    };
  }

  if (maxCodAmount !== null && params.orderTotal > maxCodAmount) {
    return {
      eligible: false,
      reason: `COD available up to ₹${maxCodAmount.toLocaleString("en-IN")}`,
      handlingFee: 0,
    };
  }

  return {
    eligible: true,
    reason: null,
    handlingFee,
  };
}
