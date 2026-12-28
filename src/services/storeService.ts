import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COMMISSION_CONFIG,
  SEED_COUPONS,
  SEED_CUSTOMER,
  SEED_ORDERS,
  SEED_PAYOUT_LEDGER,
  SEED_PRODUCTS,
  SEED_REPORTS,
  SEED_SELLERS,
  SEED_ZONES,
} from "@/data/seedData";
import { appConfig } from "@/config/appConfig";
import { DEFAULT_COD_RULES } from "@/lib/codRules";
import { CartItem, PlatformSettings, StoreSnapshot } from "@/types/store";

const STORAGE_KEY = "omnimart_store_v16";
const CART_KEY = "omnimart_cart_v1";
const COUPON_KEY = "omnimart_active_coupon_v1";
const PLATFORM_SETTINGS_KEY = "easely_platform_settings_v1";

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  appName: appConfig.appName,
  tagline: appConfig.tagline,
  supportPhone: appConfig.supportPhone,
  supportWhatsApp: appConfig.supportWhatsApp,
  primaryColor: appConfig.theme.primaryColor,
  announcementText: "Fast Local Delivery across Baramulla & Kashmir • Free Delivery above ₹1,299",
  announcementEnabled: false,
  sellerRegistrationFee: appConfig.sellerRegistrationFee,
  defaultCommissionPercent: appConfig.defaultCommissionPercent,
  shippingFeePerOrder: appConfig.shippingFeePerOrder,
  defaultDeliveryFee: appConfig.defaultDeliveryFee,
  freeDeliveryAbove: appConfig.freeDeliveryThreshold,
  freeDeliveryPincodes: ["193121"],
  minOrderAmount: appConfig.minOrderAmount,
  showFlashDeals: true,
  showOfficialStores: true,
  groceriesEnabled: false,
  codRules: DEFAULT_COD_RULES,
  autoApproveVerifiedVideos: true,
};

export function loadPlatformSettings(): PlatformSettings {
  if (typeof window === "undefined") return DEFAULT_PLATFORM_SETTINGS;
  try {
    const raw = localStorage.getItem(PLATFORM_SETTINGS_KEY);
    if (!raw) return DEFAULT_PLATFORM_SETTINGS;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...(JSON.parse(raw) as Partial<PlatformSettings>) };
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export function savePlatformSettings(settings: PlatformSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PLATFORM_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getDefaultSnapshot(): StoreSnapshot {
  return {
    products: SEED_PRODUCTS,
    categories: SEED_CATEGORIES,
    zones: SEED_ZONES,
    coupons: SEED_COUPONS,
    banners: SEED_BANNERS,
    orders: SEED_ORDERS,
    sellers: SEED_SELLERS,
    commissionConfig: SEED_COMMISSION_CONFIG,
    payoutLedger: SEED_PAYOUT_LEDGER,
    reports: SEED_REPORTS,
    customer: SEED_CUSTOMER,
    selectedZoneId: SEED_ZONES[0]?.id ?? "zone-default",
    platformSettings: DEFAULT_PLATFORM_SETTINGS,
  };
}

export function loadStoreSnapshot(): StoreSnapshot {
  if (typeof window === "undefined") {
    return getDefaultSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = getDefaultSnapshot();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    const def = getDefaultSnapshot();
    return {
      products: parsed.products?.length ? parsed.products : def.products,
      categories: parsed.categories?.length ? parsed.categories : def.categories,
      zones: parsed.zones?.length ? parsed.zones : def.zones,
      coupons: parsed.coupons?.length ? parsed.coupons : def.coupons,
      banners: parsed.banners?.length ? parsed.banners : def.banners,
      orders: parsed.orders ?? def.orders,
      sellers: parsed.sellers?.length ? parsed.sellers : def.sellers,
      commissionConfig: parsed.commissionConfig ?? def.commissionConfig,
      payoutLedger: parsed.payoutLedger ?? def.payoutLedger,
      reports: parsed.reports ?? def.reports,
      customer: parsed.customer ?? def.customer,
      selectedZoneId: parsed.selectedZoneId ?? def.selectedZoneId,
    };
  } catch {
    return getDefaultSnapshot();
  }
}

export function saveStoreSnapshot(snapshot: StoreSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAppliedCoupon(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(COUPON_KEY);
  } catch {
    return null;
  }
}

export function saveAppliedCoupon(code: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (code) {
      window.localStorage.setItem(COUPON_KEY, code);
    } else {
      window.localStorage.removeItem(COUPON_KEY);
    }
  } catch {
    // Ignore
  }
}
