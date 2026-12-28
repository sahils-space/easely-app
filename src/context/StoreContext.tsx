"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { appConfig } from "@/config/appConfig";
import { triggerHaptic } from "@/lib/haptics";
import { getStoredReferral } from "@/lib/referral";
import { getActiveFlashSaleForProduct } from "@/lib/flashSales";
import {
  calculateDeliveryFee,
  DeliveryFeeResult,
  DeliveryReason,
} from "@/lib/deliveryFee";
import {
  DEFAULT_PLATFORM_SETTINGS,
  getDefaultSnapshot,
  loadAppliedCoupon,
  loadCart,
  loadPlatformSettings,
  loadStoreSnapshot,
  saveAppliedCoupon,
  saveCart,
  savePlatformSettings,
  saveStoreSnapshot,
} from "@/services/storeService";
import { ordersService } from "@/services/ordersService";
import {
  Address,
  CartItem,
  Category,
  CategorySlug,
  CommissionConfig,
  Coupon,
  CustomerProfile,
  DeliveryZone,
  FlashSaleItem,
  HeroBanner,
  Order,
  OrderStatus,
  PaymentMethod,
  PayoutLedgerEntry,
  PlatformSettings,
  Product,
  ProductReport,
  ProductReview,
  ReportReason,
  Seller,
  StoreSnapshot,
} from "@/types/store";

interface CartTotals {
  itemCount: number;
  mrpTotal: number;
  subtotal: number;
  productDiscount: number;
  couponDiscount: number;
  deliveryFee: number;
  deliveryReason: DeliveryReason;
  total: number;
  freeDeliveryThreshold: number;
  amountToFreeDelivery: number;
  meetsMinOrder: boolean;
}

interface StoreContextValue {
  isHydrated: boolean;
  products: Product[];
  visibleProducts: Product[];
  categories: Category[];
  zones: DeliveryZone[];
  coupons: Coupon[];
  banners: HeroBanner[];
  orders: Order[];
  userOrders: Order[];
  sellers: Seller[];
  commissionConfig: CommissionConfig;
  platformSettings: PlatformSettings;
  payoutLedger: PayoutLedgerEntry[];
  reports: ProductReport[];
  customer: CustomerProfile;
  selectedZone: DeliveryZone;
  cart: CartItem[];
  cartTotals: CartTotals;
  calculateDeliveryForPincode: (pincode?: string) => DeliveryFeeResult;
  appliedCoupon: Coupon | null;
  isCartOpen: boolean;
  isLocationModalOpen: boolean;
  authPromptOpen: boolean;
  setCartOpen: (open: boolean) => void;
  setLocationModalOpen: (open: boolean) => void;
  setAuthPromptOpen: (open: boolean) => void;
  selectZone: (zoneId: string) => void;
  selectZoneByPincode: (pincode: string) => DeliveryZone | null;
  getSellerById: (sellerId: string) => Seller | undefined;
  getEffectiveCommissionPct: (sellerId: string, categorySlug: CategorySlug) => number;
  addToCart: (productId: string, variantId: string, qty?: number) => void;
  updateCartQty: (productId: string, variantId: string, qty: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  toggleWishlist: (productId: string) => void;
  recordRecentlyViewed: (productId: string) => void;
  notifyCounts: Record<string, number>;
  subscribedNotifyIds: string[];
  flashSales: FlashSaleItem[];
  refreshFlashSales: () => void;
  getEffectivePrice: (productId: string, basePrice: number) => number;
  requestBackInStockNotify: (
    productId: string
  ) => Promise<{ ok: boolean; message: string }>;
  recordSearch: (query: string) => void;
  loginCustomer: (
    name: string,
    phone: string,
    email: string,
    userId?: string,
    avatarUrl?: string
  ) => void;
  logoutCustomer: () => void;
  addAddress: (address: Omit<Address, "id">) => Address;
  placeOrder: (params: {
    address: Address;
    paymentMethod: PaymentMethod;
    deliverySlot: string;
    gatewayOrderId?: string;
    precreatePendingPayment?: boolean;
  }) => Order;
  submitReport: (params: {
    productId: string;
    reason: ReportReason;
    notes: string;
    reporterName?: string;
  }) => ProductReport | null;
  // Seller & Super Admin actions
  buySellerHubAndApply: (params: {
    storeName: string;
    ownerName: string;
    phone: string;
    email: string;
    district: string;
    pincode: string;
    primaryCategory: CategorySlug;
    paymentMethod: "UPI" | "QR" | "ONLINE";
    transactionRef: string;
  }) => Seller;
  registerSeller: (params: {
    storeName: string;
    ownerName: string;
    phone: string;
    email: string;
    district: string;
    pincode: string;
    primaryCategory: CategorySlug;
  }) => Seller;
  submitSellerFeePayment: (
    sellerId: string,
    method: "UPI" | "QR" | "ONLINE",
    transactionRef: string
  ) => void;
  approveSeller: (sellerId: string) => void;
  updateSellerProfile: (sellerId: string, patch: Partial<Seller>) => void;
  rejectSeller: (sellerId: string) => void;
  toggleSellerVerified: (sellerId: string) => void;
  blockSeller: (sellerId: string, reason: string) => void;
  unblockSeller: (sellerId: string) => void;
  updateSellerCommission: (sellerId: string, customCommissionPct?: number) => void;
  updateCommissionConfig: (config: CommissionConfig) => void;
  moderateReport: (
    reportId: string,
    action: "Under Review" | "Dismiss" | "Warn Seller" | "Delist Product" | "Block Seller",
    note?: string
  ) => void;
  settlePayout: (payoutId: string, transactionRef: string) => void;
  upsertProduct: (product: Product) => void;
  upsertProductsBulk: (newProducts: Product[]) => void;
  deleteProduct: (productId: string) => void;
  clearAllProducts: () => void;
  clearAllOrders: () => Promise<boolean>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    note?: string,
    tracking?: { courierName?: string; trackingId?: string; trackingUrl?: string }
  ) => void;
  cancelOrder: (orderId: string) => { ok: boolean; message: string };
  addProductReview: (
    productId: string,
    review: ProductReview,
    rating: number,
    reviewCount: number
  ) => void;
  bulkUpdateOrderStatus: (orderIds: string[], status: OrderStatus) => void;
  upsertZone: (zone: DeliveryZone) => void;
  upsertCoupon: (coupon: Coupon) => void;
  deleteCoupon: (couponId: string) => void;
  upsertBanner: (banner: HeroBanner) => void;
  setBannersOrder: (banners: HeroBanner[]) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  updateSellerAdminOverrides: (
    sellerId: string,
    overrides: {
      customShippingFee?: number | null;
      pinnedToHomepage?: boolean;
      adminNotes?: string;
    }
  ) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const SELLER_PREFS_KEY = "easely_seller_prefs_v1";

function loadSellerPrefs(): Record<string, Partial<Seller>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SELLER_PREFS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Partial<Seller>>) : {};
  } catch {
    return {};
  }
}

function saveSellerPref(sellerId: string, patch: Partial<Seller>) {
  if (typeof window === "undefined") return;
  try {
    const all = loadSellerPrefs();
    all[sellerId] = { ...(all[sellerId] ?? {}), ...patch };
    localStorage.setItem(SELLER_PREFS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

const DELETED_PRODUCTS_KEY = "easely_deleted_products_v1";

function loadDeletedProductIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(DELETED_PRODUCTS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function addDeletedProductId(productId: string) {
  if (typeof window === "undefined") return;
  try {
    const set = loadDeletedProductIds();
    set.add(productId);
    localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify([...set]));
  } catch {
    // ignore storage quota errors
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<StoreSnapshot>(getDefaultSnapshot);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [notifyCounts, setNotifyCounts] = useState<Record<string, number>>({});
  const [subscribedNotifyIds, setSubscribedNotifyIds] = useState<string[]>([]);
  const [flashSales, setFlashSales] = useState<FlashSaleItem[]>([]);
  const syncedUserEmailRef = React.useRef<string>("");

  const refreshFlashSales = useCallback(() => {
    fetch("/api/flash-sales", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; flashSales?: FlashSaleItem[] }) => {
        if (d?.ok && Array.isArray(d.flashSales)) {
          setFlashSales(d.flashSales);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshFlashSales();
  }, [refreshFlashSales]);

  const getEffectivePrice = useCallback(
    (productId: string, basePrice: number) => {
      const activeSale = getActiveFlashSaleForProduct(productId, flashSales);
      if (activeSale && activeSale.flashPrice < basePrice) {
        return activeSale.flashPrice;
      }
      return basePrice;
    },
    [flashSales]
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  useEffect(() => {
    const hydrateTimer = setTimeout(() => {
      const local = loadStoreSnapshot();
      const storedPlatform = loadPlatformSettings();
      setSnapshot({ ...local, platformSettings: storedPlatform });
      setCart(loadCart());
      setAppliedCouponCode(loadAppliedCoupon());
      setIsHydrated(true);

      // Hydrate from Supabase cloud DB if tables are ready
      fetch("/api/store", { cache: "no-store" })
        .then((r) => r.json())
        .then((res) => {
          if (res?.tablesReady && res?.data) {
            const hasCloudSellers = Array.isArray(res.data.sellers) && res.data.sellers.length > 0;
            if (hasCloudSellers) {
              const prefs = loadSellerPrefs();
              const deletedIds = loadDeletedProductIds();
              setSnapshot((prev) => {
                const cloudProducts = ((res.data.products ?? prev.products) as Product[]).filter(
                  (p) => !deletedIds.has(p.id)
                );
                const merged: StoreSnapshot = {
                  ...prev,
                  products: cloudProducts,
                  sellers: (res.data.sellers ?? prev.sellers).map((s: Seller) => {
                    const p = prefs[s.id] ?? {};
                    return {
                      ...s,
                      logoUrl: p.logoUrl ?? s.logoUrl,
                      bannerUrl: p.bannerUrl ?? s.bannerUrl,
                      bio: p.bio ?? s.bio,
                      pickupAddress: p.pickupAddress ?? s.pickupAddress,
                      isPaused: s.isPaused ?? p.isPaused ?? false,
                      dispatchTime: s.dispatchTime ?? p.dispatchTime,
                      upiId: s.upiId ?? p.upiId,
                      bankAccount: s.bankAccount ?? p.bankAccount,
                      ifscCode: s.ifscCode ?? p.ifscCode,
                      orderNotificationEmail:
                        s.orderNotificationEmail ?? p.orderNotificationEmail,
                      payoutDetails: s.payoutDetails ?? p.payoutDetails,
                      customShippingFee: s.customShippingFee ?? p.customShippingFee,
                      pinnedToHomepage: s.pinnedToHomepage ?? p.pinnedToHomepage,
                      adminNotes: s.adminNotes ?? p.adminNotes,
                      shopAccentColor: s.shopAccentColor ?? p.shopAccentColor,
                      pinnedProductIds: s.pinnedProductIds ?? p.pinnedProductIds,
                      shopAnnouncement: s.shopAnnouncement ?? p.shopAnnouncement,
                      shopAnnouncementEnabled:
                        s.shopAnnouncementEnabled ?? p.shopAnnouncementEnabled,
                      dispatchCutoffTime:
                        s.dispatchCutoffTime ?? p.dispatchCutoffTime,
                      pauseMessage: s.pauseMessage ?? p.pauseMessage,
                      defaultReturnPolicy:
                        s.defaultReturnPolicy ?? p.defaultReturnPolicy,
                      gstin: s.gstin ?? p.gstin,
                      invoiceThankYouNote:
                        s.invoiceThankYouNote ?? p.invoiceThankYouNote,
                    };
                  }),
                  orders: res.data.orders ?? prev.orders,
                  payoutLedger: res.data.payoutLedger ?? prev.payoutLedger,
                  reports: res.data.reports ?? prev.reports,
                  coupons: Array.isArray(res.data.coupons)
                    ? res.data.coupons
                    : prev.coupons,
                  platformSettings: res.data.platformSettings
                    ? res.data.platformSettings
                    : prev.platformSettings,
                };
                if (res.data.platformSettings) {
                  savePlatformSettings(res.data.platformSettings);
                }
                saveStoreSnapshot(merged);
                return merged;
              });
            } else {
              // First-time seed to Supabase
              fetch("/api/store", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(local),
              }).catch(() => undefined);
            }
          }
        })
        .catch(() => undefined);
    }, 0);

    // Register PWA service worker safely
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    // Cross-tab sync so /admin and /seller edits reflect immediately across tabs
    const onStorage = (e: StorageEvent) => {
      if (e.key === "omnimart_store_v13") {
        setSnapshot(loadStoreSnapshot());
      }
      if (e.key === "omnimart_cart_v1") {
        setCart(loadCart());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      clearTimeout(hydrateTimer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const key = ordersService.getAccountVaultKey(snapshot.customer);
    if (!key) return;
    ordersService.saveUserVault(key, {
      name: snapshot.customer.name,
      phone: snapshot.customer.phone,
      email: snapshot.customer.email,
      addresses: snapshot.customer.addresses,
      wishlist: snapshot.customer.wishlist,
      recentlyViewed: snapshot.customer.recentlyViewed,
      recentSearches: snapshot.customer.recentSearches,
      cart,
    });
  }, [cart, isHydrated, snapshot.customer]);

  const updateSnapshot = useCallback((updater: (prev: StoreSnapshot) => StoreSnapshot) => {
    setSnapshot((prev) => {
      const next = updater(prev);
      saveStoreSnapshot(next);
      fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => undefined);
      return next;
    });
  }, []);

  const getSellerById = useCallback(
    (sellerId: string) => snapshot.sellers.find((s) => s.id === sellerId),
    [snapshot.sellers]
  );

  const visibleProducts = useMemo(() => {
    const sellerMap = new Map(snapshot.sellers.map((s) => [s.id, s]));
    return snapshot.products.filter((p) => {
      if (!p.isActive) return false;
      const seller = sellerMap.get(p.sellerId);
      // If product belongs to an existing seller, require seller.status === "active" and not paused
      if (seller) return seller.status === "active" && !seller.isPaused;
      // Platform-owned or unlinked products render cleanly under main store name
      return true;
    });
  }, [snapshot.products, snapshot.sellers]);

  const platformSettings = snapshot.platformSettings ?? DEFAULT_PLATFORM_SETTINGS;

  const getEffectiveCommissionPct = useCallback(
    (sellerId: string, categorySlug: CategorySlug) => {
      const seller = snapshot.sellers.find((s) => s.id === sellerId);
      if (
        seller?.customCommissionPct !== undefined &&
        seller?.customCommissionPct !== null &&
        Number.isFinite(seller.customCommissionPct)
      ) {
        return seller.customCommissionPct;
      }
      return (
        snapshot.commissionConfig.categoryRates[categorySlug] ??
        platformSettings.defaultCommissionPercent ??
        snapshot.commissionConfig.globalDefaultPct
      );
    },
    [snapshot.sellers, snapshot.commissionConfig, platformSettings.defaultCommissionPercent]
  );

  const selectedZone = useMemo<DeliveryZone>(() => {
    return (
      snapshot.zones.find((z) => z.id === snapshot.selectedZoneId) ??
      snapshot.zones[0] ?? {
        id: "zone-default",
        pincode: "",
        town: "Your Area",
        district: "India",
        state: "",
        deliveryType: "quick",
        etaText: "Fast Dispatch Available",
        deliveryFee: platformSettings.defaultDeliveryFee ?? appConfig.defaultDeliveryFee,
        freeAbove: platformSettings.freeDeliveryAbove ?? appConfig.freeDeliveryThreshold,
        codEnabled: true,
        isServiceable: true,
      }
    );
  }, [snapshot.zones, snapshot.selectedZoneId]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    return (
      snapshot.coupons.find(
        (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.isActive
      ) ?? null
    );
  }, [snapshot.coupons, appliedCouponCode]);

  const cartTotals = useMemo<CartTotals>(() => {
    let itemCount = 0;
    let mrpTotal = 0;
    let subtotal = 0;

    for (const item of cart) {
      const product = visibleProducts.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) continue;
      const effectivePrice = getEffectivePrice(product.id, variant.price);
      itemCount += item.quantity;
      mrpTotal += Math.max(variant.mrp, variant.price) * item.quantity;
      subtotal += effectivePrice * item.quantity;
    }

    const productDiscount = Math.max(0, mrpTotal - subtotal);

    let couponDiscount = 0;
    if (appliedCoupon) {
      let eligibleSubtotal = subtotal;
      if (appliedCoupon.sellerId) {
        eligibleSubtotal = cart.reduce((sum, item) => {
          const p = visibleProducts.find((x) => x.id === item.productId);
          const v = p?.variants.find((vx) => vx.id === item.variantId);
          if (!p || !v || p.sellerId !== appliedCoupon.sellerId) return sum;
          return sum + v.price * item.quantity;
        }, 0);
      } else if (appliedCoupon.categorySlug) {
        eligibleSubtotal = cart.reduce((sum, item) => {
          const p = visibleProducts.find((x) => x.id === item.productId);
          const v = p?.variants.find((vx) => vx.id === item.variantId);
          if (!p || !v || p.categorySlug !== appliedCoupon.categorySlug) return sum;
          return sum + v.price * item.quantity;
        }, 0);
      }

      if (eligibleSubtotal > 0 && eligibleSubtotal >= appliedCoupon.minOrder) {
        if (appliedCoupon.discountType === "flat") {
          couponDiscount = appliedCoupon.discountValue;
        } else {
          const raw = Math.round(
            (eligibleSubtotal * appliedCoupon.discountValue) / 100
          );
          couponDiscount = appliedCoupon.maxDiscount
            ? Math.min(raw, appliedCoupon.maxDiscount)
            : raw;
        }
        couponDiscount = Math.min(couponDiscount, eligibleSubtotal);
      }
    }

    const afterCoupon = Math.max(0, subtotal - couponDiscount);
    const cartItemsForFee = cart
      .map((item) => {
        const product = visibleProducts.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.id === item.variantId);
        if (!product || !variant) return null;
        return {
          deliveryType: product.deliveryType ?? ("standard" as const),
          price: variant.price,
          quantity: item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const deliveryCalc =
      itemCount === 0
        ? {
            fee: 0,
            reason: "standard_80" as DeliveryReason,
            isFree: true,
            amountToFreeDelivery: 0,
            defaultFee:
              platformSettings.defaultDeliveryFee ?? appConfig.defaultDeliveryFee,
            freeAbove:
              platformSettings.freeDeliveryAbove ?? appConfig.freeDeliveryThreshold,
            matchedPincode: null,
          }
        : calculateDeliveryFee({
            items: cartItemsForFee,
            subtotal: afterCoupon,
            config: {
              defaultDeliveryFee:
                platformSettings.defaultDeliveryFee ?? appConfig.defaultDeliveryFee,
              freeDeliveryAbove:
                platformSettings.freeDeliveryAbove ?? appConfig.freeDeliveryThreshold,
              freeDeliveryPincodes: platformSettings.freeDeliveryPincodes,
            },
          });

    return {
      itemCount,
      mrpTotal,
      subtotal,
      productDiscount,
      couponDiscount,
      deliveryFee: deliveryCalc.fee,
      deliveryReason: deliveryCalc.reason,
      total: afterCoupon + deliveryCalc.fee,
      freeDeliveryThreshold: deliveryCalc.freeAbove,
      amountToFreeDelivery: deliveryCalc.amountToFreeDelivery,
      meetsMinOrder: subtotal >= (platformSettings.minOrderAmount ?? appConfig.minOrderAmount),
    };
  }, [
    cart,
    visibleProducts,
    getEffectivePrice,
    appliedCoupon,
    platformSettings.defaultDeliveryFee,
    platformSettings.freeDeliveryAbove,
    platformSettings.freeDeliveryPincodes,
    platformSettings.minOrderAmount,
  ]);

  const calculateDeliveryForPincode = useCallback(
    (pincode?: string): DeliveryFeeResult => {
      const cartItemsForFee = cart
        .map((item) => {
          const product = visibleProducts.find((p) => p.id === item.productId);
          const variant = product?.variants.find((v) => v.id === item.variantId);
          if (!product || !variant) return null;
          return {
            deliveryType: product.deliveryType ?? ("standard" as const),
            price: variant.price,
            quantity: item.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const afterCoupon = Math.max(
        0,
        cartTotals.subtotal - cartTotals.couponDiscount
      );
      if (cartItemsForFee.length === 0) {
        return {
          fee: 0,
          reason: "standard_80",
          isFree: true,
          amountToFreeDelivery: 0,
          defaultFee:
            platformSettings.defaultDeliveryFee ?? appConfig.defaultDeliveryFee,
          freeAbove:
            platformSettings.freeDeliveryAbove ?? appConfig.freeDeliveryThreshold,
          matchedPincode: null,
        };
      }
      return calculateDeliveryFee({
        items: cartItemsForFee,
        subtotal: afterCoupon,
        pincode,
        config: {
          defaultDeliveryFee:
            platformSettings.defaultDeliveryFee ?? appConfig.defaultDeliveryFee,
          freeDeliveryAbove:
            platformSettings.freeDeliveryAbove ?? appConfig.freeDeliveryThreshold,
          freeDeliveryPincodes: platformSettings.freeDeliveryPincodes,
        },
      });
    },
    [
      cart,
      visibleProducts,
      cartTotals.subtotal,
      cartTotals.couponDiscount,
      platformSettings.defaultDeliveryFee,
      platformSettings.freeDeliveryAbove,
      platformSettings.freeDeliveryPincodes,
    ]
  );

  const selectZone = useCallback(
    (zoneId: string) => {
      updateSnapshot((prev) => ({ ...prev, selectedZoneId: zoneId }));
    },
    [updateSnapshot]
  );

  const selectZoneByPincode = useCallback(
    (pincode: string) => {
      const found = snapshot.zones.find(
        (z) => z.pincode === pincode.trim() && z.isServiceable
      );
      if (found) {
        updateSnapshot((prev) => ({ ...prev, selectedZoneId: found.id }));
        return found;
      }
      return null;
    },
    [snapshot.zones, updateSnapshot]
  );

  const addToCart = useCallback(
    (productId: string, variantId: string, qty = 1) => {
      if (!snapshot.customer.isLoggedIn) {
        setAuthPromptOpen(true);
        return;
      }
      triggerHaptic(10);
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === productId && i.variantId === variantId
        );
        let next: CartItem[];
        if (idx >= 0) {
          next = prev.map((item, i) =>
            i === idx ? { ...item, quantity: item.quantity + qty } : item
          );
        } else {
          next = [...prev, { productId, variantId, quantity: qty }];
        }
        saveCart(next);
        return next;
      });
    },
    [snapshot.customer.isLoggedIn]
  );

  const updateCartQty = useCallback((productId: string, variantId: string, qty: number) => {
    setCart((prev) => {
      const next =
        qty <= 0
          ? prev.filter(
              (i) => !(i.productId === productId && i.variantId === variantId)
            )
          : prev.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, quantity: qty }
                : i
            );
      saveCart(next);
      return next;
    });
  }, []);

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    setCart((prev) => {
      const next = prev.filter(
        (i) => !(i.productId === productId && i.variantId === variantId)
      );
      saveCart(next);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    saveCart([]);
    setAppliedCouponCode(null);
    saveAppliedCoupon(null);
  }, []);

  const applyCoupon = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      const coupon = snapshot.coupons.find(
        (c) => c.code.toUpperCase() === clean && c.isActive
      );
      if (!coupon) {
        return { ok: false, message: "Invalid or expired coupon code." };
      }
      if (coupon.maxUses && (coupon.usedCount ?? 0) >= coupon.maxUses) {
        return { ok: false, message: `Coupon ${coupon.code} usage limit reached.` };
      }
      let eligibleSubtotal = cartTotals.subtotal;
      if (coupon.sellerId) {
        eligibleSubtotal = cart.reduce((sum, item) => {
          const p = visibleProducts.find((x) => x.id === item.productId);
          const v = p?.variants.find((vx) => vx.id === item.variantId);
          if (!p || !v || p.sellerId !== coupon.sellerId) return sum;
          return sum + v.price * item.quantity;
        }, 0);
        if (eligibleSubtotal <= 0) {
          return {
            ok: false,
            message: `${coupon.code} is valid only on that seller's store items.`,
          };
        }
      } else if (coupon.categorySlug) {
        eligibleSubtotal = cart.reduce((sum, item) => {
          const p = visibleProducts.find((x) => x.id === item.productId);
          const v = p?.variants.find((vx) => vx.id === item.variantId);
          if (!p || !v || p.categorySlug !== coupon.categorySlug) return sum;
          return sum + v.price * item.quantity;
        }, 0);
        if (eligibleSubtotal <= 0) {
          return {
            ok: false,
            message: `${coupon.code} applies only to ${coupon.categorySlug} items.`,
          };
        }
      }
      if (eligibleSubtotal < coupon.minOrder) {
        return {
          ok: false,
          message: `Minimum order of ${appConfig.currencySymbol}${coupon.minOrder} required for ${coupon.code}.`,
        };
      }
      setAppliedCouponCode(coupon.code);
      saveAppliedCoupon(coupon.code);
      return { ok: true, message: `Coupon ${coupon.code} applied!` };
    },
    [snapshot.coupons, cartTotals.subtotal, cart, visibleProducts]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
    saveAppliedCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!snapshot.customer.isLoggedIn) {
        setAuthPromptOpen(true);
        return;
      }
      triggerHaptic(10);
      updateSnapshot((prev) => {
        const exists = prev.customer.wishlist.includes(productId);
        const wishlist = exists
          ? prev.customer.wishlist.filter((id) => id !== productId)
          : [productId, ...prev.customer.wishlist];
        return { ...prev, customer: { ...prev.customer, wishlist } };
      });
    },
    [snapshot.customer.isLoggedIn, updateSnapshot]
  );

  const recordRecentlyViewed = useCallback(
    (productId: string) => {
      updateSnapshot((prev) => {
        const filtered = prev.customer.recentlyViewed.filter((id) => id !== productId);
        const recentlyViewed = [productId, ...filtered].slice(0, 10);
        return { ...prev, customer: { ...prev.customer, recentlyViewed } };
      });
    },
    [updateSnapshot]
  );

  // Fetch back-in-stock Notify Me counts & user subscriptions
  useEffect(() => {
    if (!isHydrated) return;
    const emailParam = snapshot.customer.isLoggedIn && snapshot.customer.email
      ? `?email=${encodeURIComponent(snapshot.customer.email.trim().toLowerCase())}`
      : "";
    fetch(`/api/notify-me${emailParam}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res?.ok) {
          if (res.counts) setNotifyCounts(res.counts as Record<string, number>);
          if (Array.isArray(res.subscribedProductIds)) {
            setSubscribedNotifyIds(res.subscribedProductIds as string[]);
          }
        }
      })
      .catch(() => undefined);
  }, [isHydrated, snapshot.customer.isLoggedIn, snapshot.customer.email]);

  const requestBackInStockNotify = useCallback(
    async (productId: string): Promise<{ ok: boolean; message: string }> => {
      if (!snapshot.customer.isLoggedIn || !snapshot.customer.email) {
        setAuthPromptOpen(true);
        return { ok: false, message: "Please sign in with Google first." };
      }
      try {
        const res = await fetch("/api/notify-me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId,
            email: snapshot.customer.email.trim().toLowerCase(),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          count?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.error || "Could not save alert." };
        }
        setSubscribedNotifyIds((prev) =>
          prev.includes(productId) ? prev : [...prev, productId]
        );
        if (typeof data.count === "number") {
          setNotifyCounts((prev) => ({ ...prev, [productId]: data.count! }));
        }
        return { ok: true, message: "We'll notify you when back in stock!" };
      } catch {
        return { ok: false, message: "Network error. Please try again." };
      }
    },
    [snapshot.customer.isLoggedIn, snapshot.customer.email]
  );

  // Cross-device Cart, Wishlist & Recently Viewed sync for signed-in Google users
  useEffect(() => {
    if (!isHydrated) return;
    if (!snapshot.customer.isLoggedIn || !snapshot.customer.email) {
      syncedUserEmailRef.current = "";
      return;
    }
    const email = snapshot.customer.email.trim().toLowerCase();
    if (syncedUserEmailRef.current === email) return;

    let cancelled = false;
    fetch(`/api/user/state?email=${encodeURIComponent(email)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data?.ok) return;
        const remoteCart = Array.isArray(data.cart) ? (data.cart as CartItem[]) : [];
        const remoteWishlist = Array.isArray(data.wishlist)
          ? (data.wishlist as string[])
          : [];
        const remoteRecent = Array.isArray(data.recentlyViewed)
          ? (data.recentlyViewed as string[])
          : [];

        if (remoteCart.length > 0) {
          setCart((localCart) => {
            const merged = [...remoteCart];
            for (const lc of localCart) {
              const idx = merged.findIndex(
                (rc) => rc.productId === lc.productId && rc.variantId === lc.variantId
              );
              if (idx === -1) merged.push(lc);
            }
            saveCart(merged);
            return merged;
          });
        }

        if (remoteWishlist.length > 0 || remoteRecent.length > 0) {
          updateSnapshot((prev) => {
            const mergedWishlist = Array.from(
              new Set([...remoteWishlist, ...prev.customer.wishlist])
            );
            const mergedRecent = Array.from(
              new Set([...remoteRecent, ...prev.customer.recentlyViewed])
            ).slice(0, 10);
            return {
              ...prev,
              customer: {
                ...prev.customer,
                wishlist: mergedWishlist,
                recentlyViewed: mergedRecent,
              },
            };
          });
        }
        syncedUserEmailRef.current = email;
      })
      .catch(() => {
        syncedUserEmailRef.current = email;
      });

    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    snapshot.customer.isLoggedIn,
    snapshot.customer.email,
    updateSnapshot,
  ]);

  useEffect(() => {
    if (!isHydrated || !snapshot.customer.isLoggedIn || !snapshot.customer.email) {
      return;
    }
    const email = snapshot.customer.email.trim().toLowerCase();
    if (syncedUserEmailRef.current !== email) return;

    const timer = setTimeout(() => {
      fetch("/api/user/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          cart,
          wishlist: snapshot.customer.wishlist,
          recentlyViewed: snapshot.customer.recentlyViewed.slice(0, 10),
        }),
      }).catch(() => undefined);
    }, 300);

    return () => clearTimeout(timer);
  }, [
    isHydrated,
    snapshot.customer.isLoggedIn,
    snapshot.customer.email,
    cart,
    snapshot.customer.wishlist,
    snapshot.customer.recentlyViewed,
  ]);

  const recordSearch = useCallback(
    (query: string) => {
      const q = query.trim();
      if (!q) return;
      updateSnapshot((prev) => {
        const filtered = prev.customer.recentSearches.filter(
          (s) => s.toLowerCase() !== q.toLowerCase()
        );
        return {
          ...prev,
          customer: {
            ...prev.customer,
            recentSearches: [q, ...filtered].slice(0, 8),
          },
        };
      });
    },
    [updateSnapshot]
  );

  const loginCustomer = useCallback(
    (
      name: string,
      phone: string,
      email: string,
      userId?: string,
      avatarUrl?: string
    ) => {
      const cleanEmail = ordersService.normalizeEmail(email);
      const cleanName = name.trim();
      const cleanPhone = phone.trim();
      const nextId = userId || ordersService.buildCustomerUserId(cleanEmail, cleanPhone);
      const nextVaultKey = cleanEmail || nextId;

      // Persist outgoing user's vault before switching
      const prevKey = ordersService.getAccountVaultKey(snapshot.customer);
      if (prevKey) {
        ordersService.saveUserVault(prevKey, {
          name: snapshot.customer.name,
          phone: snapshot.customer.phone,
          email: snapshot.customer.email,
          addresses: snapshot.customer.addresses,
          wishlist: snapshot.customer.wishlist,
          recentlyViewed: snapshot.customer.recentlyViewed,
          recentSearches: snapshot.customer.recentSearches,
          cart,
        });
      }

      const nextVault = ordersService.getUserVault(nextVaultKey);
      const wasLoggedInAsSomeoneElse =
        snapshot.customer.isLoggedIn && prevKey !== nextVaultKey;

      updateSnapshot((prev) => ({
        ...prev,
        customer: {
          id: nextId,
          name: cleanName || nextVault?.name || cleanEmail.split("@")[0] || "Customer",
          phone: cleanPhone || nextVault?.phone || "",
          email: cleanEmail || nextVault?.email || "",
          avatarUrl: avatarUrl || snapshot.customer.avatarUrl,
          isLoggedIn: true,
          addresses: nextVault?.addresses ?? [],
          wishlist: nextVault?.wishlist ?? [],
          recentlyViewed: nextVault?.recentlyViewed ?? [],
          recentSearches: nextVault?.recentSearches ?? [],
        },
      }));

      if (nextVault) {
        setCart(nextVault.cart ?? []);
      } else if (wasLoggedInAsSomeoneElse) {
        setCart([]);
      }
      setAppliedCouponCode(null); saveAppliedCoupon(null);
    },
    [cart, snapshot.customer, updateSnapshot]
  );

  const logoutCustomer = useCallback(() => {
    const prevKey = ordersService.getAccountVaultKey(snapshot.customer);
    if (prevKey) {
      ordersService.saveUserVault(prevKey, {
        name: snapshot.customer.name,
        phone: snapshot.customer.phone,
        email: snapshot.customer.email,
        addresses: snapshot.customer.addresses,
        wishlist: snapshot.customer.wishlist,
        recentlyViewed: snapshot.customer.recentlyViewed,
        recentSearches: snapshot.customer.recentSearches,
        cart,
      });
    }
    updateSnapshot((prev) => ({
      ...prev,
      customer: {
        id: "guest",
        name: "",
        phone: "",
        email: "",
        isLoggedIn: false,
        addresses: [],
        wishlist: [],
        recentlyViewed: [],
        recentSearches: [],
      },
    }));
    setCart([]);
    setAppliedCouponCode(null); saveAppliedCoupon(null);
  }, [cart, snapshot.customer, updateSnapshot]);

  const addAddress = useCallback(
    (address: Omit<Address, "id">): Address => {
      const created: Address = { ...address, id: `addr-${Date.now()}` };
      updateSnapshot((prev) => ({
        ...prev,
        customer: {
          ...prev.customer,
          addresses: [created, ...prev.customer.addresses],
        },
      }));
      return created;
    },
    [updateSnapshot]
  );

  const placeOrder = useCallback(
    ({
      address,
      paymentMethod,
      deliverySlot,
      gatewayOrderId,
      precreatePendingPayment,
    }: {
      address: Address;
      paymentMethod: PaymentMethod;
      deliverySlot: string;
      gatewayOrderId?: string;
      precreatePendingPayment?: boolean;
    }): Order => {
      const items = cart
        .map((item) => {
          const product = snapshot.products.find((p) => p.id === item.productId);
          const variant = product?.variants.find((v) => v.id === item.variantId);
          if (!product || !variant) return null;
          return {
            productId: product.id,
            sellerId: product.sellerId,
            slug: product.slug,
            title: product.title,
            brand: product.brand,
            variantId: variant.id,
            variantLabel: variant.label,
            image: product.images[0],
            price: variant.price,
            mrp: variant.mrp,
            quantity: item.quantity,
            categorySlug: product.categorySlug,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const now = new Date().toISOString();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const orderId = `OM-2026-${randomNum}`;
      const ownerEmail = snapshot.customer.isLoggedIn
        ? ordersService.normalizeEmail(snapshot.customer.email)
        : "";
      const ownerUserId = snapshot.customer.isLoggedIn
        ? snapshot.customer.id
        : `guest:${address.phone || randomNum}`;

      const deliveryCalc = calculateDeliveryForPincode(address.pincode);
      triggerHaptic(15);
      const order: Order = {
        id: orderId,
        customerId: ownerUserId,
        customerUserId: ownerUserId,
        customerEmail: ownerEmail || undefined,
        customerName: address.fullName,
        customerPhone: address.phone,
        address,
        items: items.map(({ categorySlug: _c, ...rest }) => rest),
        subtotal: cartTotals.subtotal,
        productDiscount: cartTotals.productDiscount,
        couponCode: appliedCoupon?.code,
        couponDiscount: cartTotals.couponDiscount,
        deliveryFee: deliveryCalc.fee,
        deliveryReason: deliveryCalc.reason,
        total: Math.max(
          0,
          cartTotals.subtotal - cartTotals.couponDiscount + deliveryCalc.fee
        ),
        paymentMethod,
        paymentStatus: "Pending",
        status: precreatePendingPayment ? "Pending Payment" : "Pending",
        gatewayOrderId,
        etaText: selectedZone.etaText,
        deliverySlot,
        referralSource: getStoredReferral(),
        createdAt: now,
        timeline: [
          {
            status: precreatePendingPayment ? "Pending Payment" : "Pending",
            timestamp: now,
            note: precreatePendingPayment
              ? "Awaiting online payment confirmation"
              : paymentMethod === "COD"
                ? "Order placed (Cash on Delivery)"
                : `Order placed via ${paymentMethod}`,
          },
        ],
      };

      // Automated Order Split Calculation per Seller
      const sellerTotals = new Map<
        string,
        { gross: number; commission: number; weightedPctSum: number }
      >();
      for (const item of items) {
        const lineGross = item.price * item.quantity;
        const pct = getEffectiveCommissionPct(item.sellerId, item.categorySlug);
        const comm = Math.round((lineGross * pct) / 100);
        const existing = sellerTotals.get(item.sellerId) ?? {
          gross: 0,
          commission: 0,
          weightedPctSum: 0,
        };
        sellerTotals.set(item.sellerId, {
          gross: existing.gross + lineGross,
          commission: existing.commission + comm,
          weightedPctSum: existing.weightedPctSum + pct * lineGross,
        });
      }

      const sellerGroups = Array.from(sellerTotals.entries());
      const isMultiSeller = sellerGroups.length > 1;

      const splitOrders: Order[] = sellerGroups.map(([sellerId, sums], idx) => {
        const subOrderId = isMultiSeller ? `${orderId}-${idx + 1}` : orderId;
        const sellerItems = items
          .filter((i) => i.sellerId === sellerId)
          .map(({ categorySlug: _c, ...rest }) => rest);
        const sellerCouponDiscount =
          appliedCoupon?.sellerId === sellerId
            ? cartTotals.couponDiscount
            : !appliedCoupon?.sellerId && idx === 0
              ? cartTotals.couponDiscount
              : 0;
        const sellerDeliveryFee = idx === 0 ? deliveryCalc.fee : 0;
        const sellerProductDiscount = sellerItems.reduce(
          (s, i) => s + Math.max(0, i.mrp - i.price) * i.quantity,
          0
        );
        return {
          id: subOrderId,
          customerId: ownerUserId,
          customerUserId: ownerUserId,
          customerEmail: ownerEmail || undefined,
          customerName: address.fullName,
          customerPhone: address.phone,
          address,
          items: sellerItems,
          subtotal: sums.gross,
          productDiscount: sellerProductDiscount,
          couponCode: sellerCouponDiscount > 0 ? appliedCoupon?.code : undefined,
          couponDiscount: sellerCouponDiscount,
          deliveryFee: sellerDeliveryFee,
          deliveryReason: deliveryCalc.reason,
          total: Math.max(0, sums.gross - sellerCouponDiscount + sellerDeliveryFee),
          paymentMethod,
          paymentStatus: "Pending",
          status: precreatePendingPayment ? "Pending Payment" : "Pending",
          gatewayOrderId,
          etaText: selectedZone.etaText,
          deliverySlot,
          referralSource: getStoredReferral(),
          createdAt: now,
          sellerId,
          timeline: [
            {
              status: precreatePendingPayment ? "Pending Payment" : "Pending",
              timestamp: now,
              note: precreatePendingPayment
                ? "Awaiting online payment confirmation"
                : "Order placed",
            },
          ],
        };
      });

      const newPayouts: PayoutLedgerEntry[] = sellerGroups.map(
        ([sellerId, sums], idx) => {
          const subOrderId = isMultiSeller ? `${orderId}-${idx + 1}` : orderId;
          const seller = snapshot.sellers.find((s) => s.id === sellerId);
          const effectivePct =
            sums.gross > 0
              ? Math.round((sums.weightedPctSum / sums.gross) * 10) / 10
              : snapshot.commissionConfig.globalDefaultPct;
          const delFee =
            seller?.customShippingFee !== undefined &&
            seller?.customShippingFee !== null
              ? seller.customShippingFee
              : platformSettings.shippingFeePerOrder ?? appConfig.shippingFeePerOrder;
          const sellerCouponDiscount =
            appliedCoupon?.sellerId === sellerId ? cartTotals.couponDiscount : 0;
          return {
            id: `PAY-${randomNum}-${idx + 1}`,
            orderId: subOrderId,
            sellerId,
            sellerName: seller?.storeName ?? "Marketplace Seller",
            grossAmount: Math.max(0, sums.gross - sellerCouponDiscount),
            commissionPct: effectivePct,
            platformCommission: sums.commission,
            deliveryFee: delFee,
            netSellerPayout: Math.max(
              0,
              sums.gross - sellerCouponDiscount - sums.commission - delFee
            ),
            status: "Pending",
            createdAt: now,
          };
        }
      );

      // Always add orders to local state immediately so /orders/[id] never flashes "Order not found"
      updateSnapshot((prev) => ({
        ...prev,
        orders: [
          ...splitOrders,
          ...prev.orders.filter((o) => !splitOrders.some((s) => s.id === o.id)),
        ],
        payoutLedger: [
          ...newPayouts,
          ...prev.payoutLedger.filter((p) => !newPayouts.some((np) => np.id === p.id)),
        ],
        // Only decrement local stock immediately for non-pending orders (COD)
        products: precreatePendingPayment
          ? prev.products
          : prev.products.map((p) => ({
              ...p,
              variants: p.variants.map((v) => {
                const ordered = items.find(
                  (i) => i.productId === p.id && i.variantId === v.id
                );
                return ordered
                  ? { ...v, stock: Math.max(0, v.stock - ordered.quantity) }
                  : v;
              }),
            })),
      }));

      // Persist orders & payout ledger to Supabase (server deducts stock & sends emails for COD)
      fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orders: splitOrders,
          payouts: newPayouts,
          precreatePendingPayment: Boolean(precreatePendingPayment),
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            const errText = await res.text().catch(() => "");
            console.error("[ORDER_SYNC_ERROR]", res.status, errText);
          }
        })
        .catch((err) => {
          console.error("[ORDER_SYNC_NETWORK_ERROR]", err);
        });

      const primaryOrder = splitOrders[0] ?? order;
      if (!precreatePendingPayment) {
        clearCart();
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem("easely_last_placed_order", primaryOrder.id);
          } catch {
            // ignore storage failures
          }
        }
      }

      return primaryOrder;
    },
    [
      cart,
      snapshot.products,
      snapshot.customer.id,
      cartTotals,
      calculateDeliveryForPincode,
      appliedCoupon,
      selectedZone.etaText,
      updateSnapshot,
      clearCart,
    ]
  );

  // Admin methods
  const upsertProduct = useCallback(
    (product: Product) => {
      updateSnapshot((prev) => {
        const exists = prev.products.some((p) => p.id === product.id);
        const products = exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products];
        return { ...prev, products };
      });
    },
    [updateSnapshot]
  );

  const upsertProductsBulk = useCallback(
    (newProducts: Product[]) => {
      if (newProducts.length === 0) return;
      updateSnapshot((prev) => ({
        ...prev,
        products: [...newProducts, ...prev.products],
      }));
    },
    [updateSnapshot]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      addDeletedProductId(productId);
      setSnapshot((prev) => {
        const next: StoreSnapshot = {
          ...prev,
          products: prev.products.filter((p) => p.id !== productId),
          reports: prev.reports.filter((r) => r.productId !== productId),
        };
        saveStoreSnapshot(next);
        return next;
      });
      fetch(`/api/store?type=product&id=${encodeURIComponent(productId)}`, {
        method: "DELETE",
      }).catch(() => undefined);
    },
    []
  );

  const clearAllProducts = useCallback(() => {
    setSnapshot((prev) => {
      const next: StoreSnapshot = {
        ...prev,
        products: [],
      };
      saveStoreSnapshot(next);
      return next;
    });
    clearCart();
    fetch("/api/store?type=all_products", { method: "DELETE" }).catch(
      () => undefined
    );
  }, [clearCart]);

  const clearAllOrders = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/store?type=all_orders", {
        method: "DELETE",
      });
      if (!res.ok) return false;
      setSnapshot((prev) => {
        const next: StoreSnapshot = {
          ...prev,
          orders: [],
          payoutLedger: [],
        };
        saveStoreSnapshot(next);
        return next;
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const updateOrderStatus = useCallback(
    (
      orderId: string,
      status: OrderStatus,
      note?: string,
      tracking?: { courierName?: string; trackingId?: string; trackingUrl?: string }
    ) => {
      const now = new Date().toISOString();
      updateSnapshot((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        const shouldRestore =
          status === "Cancelled" && target && target.status !== "Cancelled";

        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  paymentStatus: status === "Delivered" ? "Paid" : o.paymentStatus,
                  courierName: tracking?.courierName ?? o.courierName,
                  trackingId: tracking?.trackingId ?? o.trackingId,
                  trackingUrl: tracking?.trackingUrl ?? o.trackingUrl,
                  timeline: [
                    ...o.timeline,
                    {
                      status,
                      timestamp: now,
                      note: note ?? `Status updated to ${status}`,
                    },
                  ],
                }
              : o
          ),
          products: shouldRestore
            ? prev.products.map((p) => ({
                ...p,
                variants: p.variants.map((v) => {
                  const ordered = target.items.find(
                    (i) => i.productId === p.id && i.variantId === v.id
                  );
                  return ordered ? { ...v, stock: v.stock + ordered.quantity } : v;
                }),
              }))
            : prev.products,
        };
      });

      fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          status,
          note,
          ...(tracking ?? {}),
        }),
      }).catch(() => undefined);
    },
    [updateSnapshot]
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      const target = snapshot.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, message: "Order not found." };
      if (!["Pending", "Confirmed", "Packed", "Ready to Ship"].includes(target.status)) {
        return {
          ok: false,
          message: "Order cannot be cancelled after it has been dispatched.",
        };
      }
      updateOrderStatus(orderId, "Cancelled", "Cancelled by customer; stock restored");
      return { ok: true, message: "Order cancelled and stock restored." };
    },
    [snapshot.orders, updateOrderStatus]
  );

  const addProductReview = useCallback(
    (
      productId: string,
      review: ProductReview,
      rating: number,
      reviewCount: number
    ) => {
      updateSnapshot((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? {
                ...p,
                reviews: [review, ...p.reviews],
                rating,
                reviewCount,
              }
            : p
        ),
      }));
    },
    [updateSnapshot]
  );

  const bulkUpdateOrderStatus = useCallback(
    (orderIds: string[], status: OrderStatus) => {
      const now = new Date().toISOString();
      updateSnapshot((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          orderIds.includes(o.id)
            ? {
                ...o,
                status,
                timeline: [
                  ...o.timeline,
                  {
                    status,
                    timestamp: now,
                    note: `Bulk updated to ${status}`,
                  },
                ],
              }
            : o
        ),
      }));
    },
    [updateSnapshot]
  );

  const upsertZone = useCallback(
    (zone: DeliveryZone) => {
      updateSnapshot((prev) => {
        const exists = prev.zones.some((z) => z.id === zone.id);
        const zones = exists
          ? prev.zones.map((z) => (z.id === zone.id ? zone : z))
          : [...prev.zones, zone];
        return { ...prev, zones };
      });
    },
    [updateSnapshot]
  );

  const upsertCoupon = useCallback(
    (coupon: Coupon) => {
      updateSnapshot((prev) => {
        const exists = prev.coupons.some((c) => c.id === coupon.id);
        const coupons = exists
          ? prev.coupons.map((c) => (c.id === coupon.id ? coupon : c))
          : [...prev.coupons, coupon];
        return { ...prev, coupons };
      });
      fetch("/api/seller/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coupon }),
      }).catch(() => undefined);
    },
    [updateSnapshot]
  );

  const deleteCoupon = useCallback(
    (couponId: string) => {
      const target = snapshot.coupons.find((c) => c.id === couponId);
      if (target && appliedCouponCode?.toUpperCase() === target.code.toUpperCase()) {
        setAppliedCouponCode(null);
        saveAppliedCoupon(null);
      }
      updateSnapshot((prev) => ({
        ...prev,
        coupons: prev.coupons.filter((c) => c.id !== couponId),
      }));
      fetch(`/api/seller/coupons?id=${encodeURIComponent(couponId)}`, {
        method: "DELETE",
      }).catch(() => undefined);
    },
    [snapshot.coupons, appliedCouponCode, updateSnapshot]
  );

  const upsertBanner = useCallback(
    (banner: HeroBanner) => {
      updateSnapshot((prev) => {
        const exists = prev.banners.some((b) => b.id === banner.id);
        const banners = exists
          ? prev.banners.map((b) => (b.id === banner.id ? banner : b))
          : [...prev.banners, banner];
        return { ...prev, banners };
      });
    },
    [updateSnapshot]
  );

  const setBannersOrder = useCallback(
    (banners: HeroBanner[]) => {
      updateSnapshot((prev) => ({ ...prev, banners }));
    },
    [updateSnapshot]
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      updateSnapshot((prev) => {
        const nextSettings: PlatformSettings = {
          ...(prev.platformSettings ?? DEFAULT_PLATFORM_SETTINGS),
          ...patch,
        };
        savePlatformSettings(nextSettings);
        fetch("/api/admin/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings: nextSettings }),
        }).catch(() => undefined);
        return {
          ...prev,
          platformSettings: nextSettings,
          commissionConfig: {
            ...prev.commissionConfig,
            globalDefaultPct: nextSettings.defaultCommissionPercent,
          },
        };
      });
    },
    [updateSnapshot]
  );

  const updateSellerAdminOverrides = useCallback(
    (
      sellerId: string,
      overrides: {
        customShippingFee?: number | null;
        pinnedToHomepage?: boolean;
        adminNotes?: string;
      }
    ) => {
      saveSellerPref(sellerId, overrides);
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId ? { ...s, ...overrides } : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const submitReport = useCallback(
    ({
      productId,
      reason,
      notes,
      reporterName,
    }: {
      productId: string;
      reason: ReportReason;
      notes: string;
      reporterName?: string;
    }): ProductReport | null => {
      const product = snapshot.products.find((p) => p.id === productId);
      if (!product) return null;
      const seller = snapshot.sellers.find((s) => s.id === product.sellerId);
      const report: ProductReport = {
        id: `RPT-${Math.floor(200 + Math.random() * 799)}`,
        productId: product.id,
        productTitle: product.title,
        sellerId: product.sellerId,
        sellerName: seller?.storeName ?? "Unknown Seller",
        reason,
        notes: notes.trim() || reason,
        reporterName: reporterName?.trim() || snapshot.customer.name || "Customer",
        status: "Open",
        createdAt: new Date().toISOString(),
      };
      updateSnapshot((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
      }));
      return report;
    },
    [snapshot.products, snapshot.sellers, snapshot.customer.name, updateSnapshot]
  );

  const buySellerHubAndApply = useCallback(
    (params: {
      storeName: string;
      ownerName: string;
      phone: string;
      email: string;
      district: string;
      pincode: string;
      primaryCategory: CategorySlug;
      paymentMethod: "UPI" | "QR" | "ONLINE";
      transactionRef: string;
    }): Seller => {
      const now = new Date().toISOString().slice(0, 10);
      const created: Seller = {
        id: `seller-${Date.now()}`,
        storeName: params.storeName.trim(),
        ownerName: params.ownerName.trim(),
        phone: params.phone.trim(),
        email: params.email.trim(),
        district: params.district.trim(),
        pincode: params.pincode.trim(),
        primaryCategory: params.primaryCategory,
        status: "pending",
        isOfficialVerified: false,
        registrationFeePaid: true,
        registrationFeeAmount: appConfig.sellerRegistrationFee,
        feePaymentMethod: params.paymentMethod,
        feeTransactionRef: params.transactionRef.trim() || `UTR${Date.now()}`,
        feePaidAt: now,
        warnings: [],
        rating: 4.5,
        fulfillmentRate: 100,
        joinedAt: now,
      };
      updateSnapshot((prev) => ({
        ...prev,
        sellers: [created, ...prev.sellers],
      }));
      return created;
    },
    [updateSnapshot]
  );

  const registerSeller = useCallback(
    (params: {
      storeName: string;
      ownerName: string;
      phone: string;
      email: string;
      district: string;
      pincode: string;
      primaryCategory: CategorySlug;
    }): Seller => {
      const created: Seller = {
        id: `seller-${Date.now()}`,
        storeName: params.storeName.trim(),
        ownerName: params.ownerName.trim(),
        phone: params.phone.trim(),
        email: params.email.trim(),
        district: params.district.trim(),
        pincode: params.pincode.trim(),
        primaryCategory: params.primaryCategory,
        status: "payment_required",
        isOfficialVerified: false,
        registrationFeePaid: false,
        registrationFeeAmount: appConfig.sellerRegistrationFee,
        warnings: [],
        rating: 4.5,
        fulfillmentRate: 100,
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      updateSnapshot((prev) => ({
        ...prev,
        sellers: [created, ...prev.sellers],
      }));
      return created;
    },
    [updateSnapshot]
  );

  const submitSellerFeePayment = useCallback(
    (sellerId: string, method: "UPI" | "QR" | "ONLINE", transactionRef: string) => {
      const now = new Date().toISOString().slice(0, 10);
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId
            ? {
                ...s,
                status: "pending",
                registrationFeePaid: true,
                registrationFeeAmount: appConfig.sellerRegistrationFee,
                feePaymentMethod: method,
                feeTransactionRef: transactionRef.trim() || `UTR${Date.now()}`,
                feePaidAt: now,
              }
            : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const approveSeller = useCallback(
    (sellerId: string) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId
            ? { ...s, status: "active", blockReason: undefined }
            : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const updateSellerProfile = useCallback(
    (sellerId: string, patch: Partial<Seller>) => {
      saveSellerPref(sellerId, patch);
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId ? { ...s, ...patch } : s
        ),
      }));
      fetch("/api/seller/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerId, patch }),
      }).catch(() => undefined);
    },
    [updateSnapshot]
  );

  const rejectSeller = useCallback(
    (sellerId: string) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId ? { ...s, status: "rejected" } : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const toggleSellerVerified = useCallback(
    (sellerId: string) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId
            ? { ...s, isOfficialVerified: !s.isOfficialVerified }
            : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const blockSeller = useCallback(
    (sellerId: string, reason: string) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId
            ? {
                ...s,
                status: "blocked",
                blockReason:
                  reason.trim() || "Suspended by Platform Admin for policy violation.",
              }
            : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const unblockSeller = useCallback(
    (sellerId: string) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId
            ? { ...s, status: "active", blockReason: undefined }
            : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const updateSellerCommission = useCallback(
    (sellerId: string, customCommissionPct?: number) => {
      updateSnapshot((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) =>
          s.id === sellerId ? { ...s, customCommissionPct } : s
        ),
      }));
    },
    [updateSnapshot]
  );

  const updateCommissionConfig = useCallback(
    (config: CommissionConfig) => {
      updateSnapshot((prev) => ({
        ...prev,
        commissionConfig: config,
      }));
    },
    [updateSnapshot]
  );

  const moderateReport = useCallback(
    (
      reportId: string,
      action:
        | "Under Review"
        | "Dismiss"
        | "Warn Seller"
        | "Delist Product"
        | "Block Seller",
      note?: string
    ) => {
      updateSnapshot((prev) => {
        const target = prev.reports.find((r) => r.id === reportId);
        if (!target) return prev;

        const nextStatus =
          action === "Under Review"
            ? "Under Review"
            : action === "Dismiss"
              ? "Dismissed"
              : "Actioned";

        let nextSellers = prev.sellers;
        let nextProducts = prev.products;

        if (action === "Warn Seller") {
          nextSellers = prev.sellers.map((s) =>
            s.id === target.sellerId
              ? {
                  ...s,
                  warnings: [
                    `Warning (${target.id}): ${target.reason} — ${note || target.notes}`,
                    ...s.warnings,
                  ],
                }
              : s
          );
        } else if (action === "Delist Product") {
          nextProducts = prev.products.map((p) =>
            p.id === target.productId ? { ...p, isActive: false } : p
          );
        } else if (action === "Block Seller") {
          nextSellers = prev.sellers.map((s) =>
            s.id === target.sellerId
              ? {
                  ...s,
                  status: "blocked",
                  blockReason: note || `Blocked due to report ${target.id} (${target.reason})`,
                }
              : s
          );
        }

        return {
          ...prev,
          sellers: nextSellers,
          products: nextProducts,
          reports: prev.reports.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  status: nextStatus,
                  resolutionNote: note || action,
                }
              : r
          ),
        };
      });
    },
    [updateSnapshot]
  );

  const settlePayout = useCallback(
    (payoutId: string, transactionRef: string) => {
      const now = new Date().toISOString();
      updateSnapshot((prev) => ({
        ...prev,
        payoutLedger: prev.payoutLedger.map((entry) =>
          entry.id === payoutId
            ? {
                ...entry,
                status: "Settled",
                transactionRef: transactionRef.trim() || `UTR${Date.now()}`,
                settledAt: now,
              }
            : entry
        ),
      }));
    },
    [updateSnapshot]
  );

  const resetDemoData = useCallback(() => {
    const def = getDefaultSnapshot();
    setSnapshot(def);
    saveStoreSnapshot(def);
    clearCart();
  }, [clearCart]);

  return (
    <StoreContext.Provider
      value={{
        isHydrated,
        products: snapshot.products,
        visibleProducts,
        categories: snapshot.categories,
        zones: snapshot.zones,
        coupons: snapshot.coupons,
        banners: snapshot.banners,
        orders: snapshot.orders,
        userOrders: ordersService.getOrdersForUser(
          snapshot.orders,
          snapshot.customer
        ),
        sellers: snapshot.sellers,
        commissionConfig: snapshot.commissionConfig,
        platformSettings,
        payoutLedger: snapshot.payoutLedger,
        reports: snapshot.reports,
        customer: snapshot.customer,
        selectedZone,
        cart,
        cartTotals,
        calculateDeliveryForPincode,
        appliedCoupon,
        isCartOpen,
        isLocationModalOpen,
        authPromptOpen,
        setCartOpen,
        setLocationModalOpen,
        setAuthPromptOpen,
        selectZone,
        selectZoneByPincode,
        getSellerById,
        getEffectiveCommissionPct,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
        recordRecentlyViewed,
        notifyCounts,
        subscribedNotifyIds,
        flashSales,
        refreshFlashSales,
        getEffectivePrice,
        requestBackInStockNotify,
        recordSearch,
        loginCustomer,
        logoutCustomer,
        addAddress,
        placeOrder,
        submitReport,
        buySellerHubAndApply,
        registerSeller,
        submitSellerFeePayment,
        approveSeller,
        updateSellerProfile,
        rejectSeller,
        toggleSellerVerified,
        blockSeller,
        unblockSeller,
        updateSellerCommission,
        updateCommissionConfig,
        moderateReport,
        settlePayout,
        upsertProduct,
        upsertProductsBulk,
        deleteProduct,
        clearAllProducts,
        clearAllOrders,
        updateOrderStatus,
        cancelOrder,
        addProductReview,
        bulkUpdateOrderStatus,
        upsertZone,
        upsertCoupon,
        deleteCoupon,
        upsertBanner,
        setBannersOrder,
        updatePlatformSettings,
        updateSellerAdminOverrides,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
