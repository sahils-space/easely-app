"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Bell,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  IndianRupee,
  LogOut,
  MessageCircle,
  Package,
  PauseCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UploadCloud,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";
import { CategorySlug, OrderStatus, Product } from "@/types/store";
import {
  createRazorpayOrder,
  launchLiveRazorpay,
  RazorpayCheckoutModal,
  RazorpaySuccessPayload,
} from "@/components/payments/RazorpayCheckoutModal";
import { BulkCatalogUpload } from "@/components/seller/BulkCatalogUpload";
import { AdvancedProductUploader } from "@/components/seller/AdvancedProductUploader";
import { SellerSettingsTab } from "@/components/seller/SellerSettingsTab";
import { SellerDashboardWorkspace } from "@/components/seller/SellerDashboardWorkspace";
import { EmailOtpGoogleAuth } from "@/components/auth/EmailOtpGoogleAuth";

type SellerTab =
  | "overview"
  | "products"
  | "add-product"
  | "upload"
  | "orders"
  | "payouts"
  | "settings";
type SellerOrderFilter =
  | "All"
  | "Pending"
  | "Packed"
  | "Ready to Ship"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Returned";

const SELLER_SESSION_KEY = "easely_seller_session_v1";

export default function SellerHubPage() {
  const {
    sellers,
    products,
    categories,
    orders,
    payoutLedger,
    customer,
    getEffectiveCommissionPct,
    buySellerHubAndApply,
    submitSellerFeePayment,
    upsertProduct,
    deleteProduct,
    updateOrderStatus,
  } = useStore();

  const [activeSellerId, setActiveSellerId] = useState<string>("");
  const [authMode, setAuthMode] = useState<"register" | "signin">("signin");
  const [signInError, setSignInError] = useState("");

  const [activeTab, setActiveTab] = useState<SellerTab>("overview");
  const [orderFilter, setOrderFilter] = useState<SellerOrderFilter>("All");
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sellerToast, setSellerToast] = useState<string | null>(null);
  const [shopCopied, setShopCopied] = useState(false);

  // Registration form
  const [regStore, setRegStore] = useState("");
  const [regOwner, setRegOwner] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDistrict, setRegDistrict] = useState("Baramulla");
  const [regPincode, setRegPincode] = useState("193121");
  const [regCategory, setRegCategory] = useState<CategorySlug>("groceries");

  const [rzpSession, setRzpSession] = useState<{
    open: boolean;
    orderId: string;
    mode: "register" | "activate_existing";
  } | null>(null);
  const [rzpLoading, setRzpLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const saved = window.sessionStorage.getItem(SELLER_SESSION_KEY);
      if (saved) {
        setActiveSellerId(saved);
        return;
      }
      if (customer.isLoggedIn && customer.email) {
        const matched = sellers.find(
          (s) => s.email.toLowerCase() === customer.email.toLowerCase()
        );
        if (matched) {
          setActiveSellerId(matched.id);
          window.sessionStorage.setItem(SELLER_SESSION_KEY, matched.id);
        } else {
          setRegEmail((prev) => prev || customer.email);
          setRegOwner((prev) => prev || customer.name);
        }
      }
    }, 0);
    return () => clearTimeout(t);
  }, [customer.isLoggedIn, customer.email, customer.name, sellers]);

  const currentSeller = useMemo(
    () => sellers.find((s) => s.id === activeSellerId) ?? null,
    [sellers, activeSellerId]
  );

  const myProducts = useMemo(
    () => (currentSeller ? products.filter((p) => p.sellerId === currentSeller.id) : []),
    [products, currentSeller]
  );

  const myOrders = useMemo(
    () =>
      currentSeller
        ? orders.filter((o) =>
            o.items.some((i) => i.sellerId === currentSeller.id)
          )
        : [],
    [orders, currentSeller]
  );

  const filteredOrders = useMemo(
    () =>
      myOrders.filter((o) =>
        orderFilter === "All" ? true : o.status === orderFilter
      ),
    [myOrders, orderFilter]
  );

  const myPayouts = useMemo(
    () =>
      currentSeller
        ? payoutLedger.filter((p) => p.sellerId === currentSeller.id)
        : [],
    [payoutLedger, currentSeller]
  );

  const grossSales = myPayouts.reduce((acc, p) => acc + p.grossAmount, 0);
  const commissionDeducted = myPayouts.reduce(
    (acc, p) => acc + p.platformCommission,
    0
  );
  const netEarnings = myPayouts.reduce((acc, p) => acc + p.netSellerPayout, 0);
  const pendingOrdersCount = myOrders.filter(
    (o) => o.status === "Pending" || o.status === "Packed"
  ).length;

  const isLocked =
    !currentSeller ||
    currentSeller.status === "payment_required" ||
    currentSeller.status === "blocked" ||
    currentSeller.status === "pending" ||
    currentSeller.status === "rejected";

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayOrdersCount = myOrders.filter((o) =>
    o.createdAt.startsWith(todayPrefix)
  ).length;
  const activeListingsCount = myProducts.filter((p) => p.isActive).length;
  const lowStockProducts = myProducts.filter(
    (p) => (p.variants[0]?.stock ?? 0) > 0 && (p.variants[0]?.stock ?? 0) <= 5
  );
  const outOfStockCount = myProducts.filter(
    (p) => (p.variants[0]?.stock ?? 0) === 0
  ).length;
  const profileChecks = currentSeller
    ? [
        Boolean(currentSeller.logoUrl),
        Boolean(currentSeller.bannerUrl),
        Boolean(currentSeller.bio),
        Boolean(currentSeller.pickupAddress),
        Boolean(currentSeller.upiId || currentSeller.bankAccount),
      ]
    : [];
  const profileCompletionPct = profileChecks.length
    ? Math.round(
        (profileChecks.filter(Boolean).length / profileChecks.length) * 100
      )
    : 0;
  const filteredInventory = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    if (!q) return myProducts;
    return myProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku?.toLowerCase().includes(q))
    );
  }, [myProducts, inventoryQuery]);
  const selectedOrder = useMemo(
    () => myOrders.find((o) => o.id === selectedOrderId) ?? null,
    [myOrders, selectedOrderId]
  );

  const handleInlineUpdateProduct = (
    p: Product,
    patch: { price?: number; mrp?: number; stock?: number; isActive?: boolean }
  ) => {
    const nextVariants = [...p.variants];
    if (nextVariants[0]) {
      nextVariants[0] = {
        ...nextVariants[0],
        price: patch.price !== undefined ? Math.max(1, patch.price) : nextVariants[0].price,
        mrp: patch.mrp !== undefined ? Math.max(1, patch.mrp) : nextVariants[0].mrp,
        stock: patch.stock !== undefined ? Math.max(0, patch.stock) : nextVariants[0].stock,
      };
    }
    upsertProduct({
      ...p,
      variants: nextVariants,
      isActive: patch.isActive !== undefined ? patch.isActive : p.isActive,
    });
  };

  const selectSellerSession = (sellerId: string) => {
    setActiveSellerId(sellerId);
    if (typeof window !== "undefined") {
      if (sellerId) window.sessionStorage.setItem(SELLER_SESSION_KEY, sellerId);
      else window.sessionStorage.removeItem(SELLER_SESSION_KEY);
    }
  };

  const handleRazorpaySuccess = (payload: RazorpaySuccessPayload) => {
    if (!rzpSession) return;
    const methodMap = {
      UPI: "UPI" as const,
      CARD: "ONLINE" as const,
      NETBANKING: "ONLINE" as const,
      WALLET: "ONLINE" as const,
    };
    const payMethod = methodMap[payload.method] ?? "ONLINE";

    if (rzpSession.mode === "register") {
      const created = buySellerHubAndApply({
        storeName: regStore,
        ownerName: regOwner,
        phone: regPhone || "9622605714",
        email: regEmail || "seller@easely.store",
        district: regDistrict,
        pincode: regPincode,
        primaryCategory: regCategory,
        paymentMethod: payMethod,
        transactionRef: payload.razorpay_payment_id,
      });
      selectSellerSession(created.id);
      setRegStore("");
      setRegOwner("");
      setRegPhone("");
      setRegEmail("");
    } else if (currentSeller) {
      submitSellerFeePayment(
        currentSeller.id,
        payMethod,
        payload.razorpay_payment_id
      );
    }
    setRzpSession(null);
  };

  const startRazorpayForSeller = async (mode: "register" | "activate_existing") => {
    if (mode === "register" && (!regStore.trim() || !regOwner.trim())) return;
    setRzpLoading(true);
    try {
      const order = await createRazorpayOrder({
        amountInRupees: appConfig.sellerRegistrationFee,
        receipt: `seller_fee_${Date.now()}`,
        notes: {
          purpose: "Seller Hub Onboarding",
          storeName: mode === "register" ? regStore : currentSeller?.storeName || "",
        },
      });

      if (order.mode === "live" || order.mode === "live_key_only") {
        const launched = await launchLiveRazorpay({
          keyId: order.keyId,
          orderId: order.orderId,
          amount: order.amount,
          name: appConfig.appName,
          description: `Seller Hub Onboarding (${formatPrice(appConfig.sellerRegistrationFee)})`,
          prefillName: mode === "register" ? regOwner : currentSeller?.ownerName,
          prefillPhone: mode === "register" ? regPhone : currentSeller?.phone,
          prefillEmail: mode === "register" ? regEmail : currentSeller?.email,
          onSuccess: handleRazorpaySuccess,
          onDismiss: () => setRzpSession(null),
        });
        if (launched) {
          setRzpSession({ open: false, orderId: order.orderId, mode });
          return;
        }
      }

      setRzpSession({ open: true, orderId: order.orderId, mode });
    } finally {
      setRzpLoading(false);
    }
  };

  // Unauthenticated Seller Onboarding / Sign-In Screen
  if (!currentSeller) {
    return (
      <div className="mx-auto max-w-3xl px-3 py-8 sm:px-6 space-y-5">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#0C831F]">
                <Store className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[#111827]">
                  Sell on {appConfig.appName} — Seller Hub
                </h1>
                <p className="text-xs text-[#6B7280]">
                  Sign in to manage your store, products, and orders.
                </p>
              </div>
            </div>

            <div className="flex gap-1.5 rounded-xl bg-[#F4F6F8] p-1 text-xs">
              <button
                type="button"
                onClick={() => setAuthMode("signin")}
                className={`rounded-lg px-3 py-1.5 font-bold ${
                  authMode === "signin"
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#6B7280]"
                }`}
              >
                Seller Sign-In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className={`rounded-lg px-3 py-1.5 font-bold ${
                  authMode === "register"
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#6B7280]"
                }`}
              >
                Register Store
              </button>
            </div>
          </div>

          {authMode === "register" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void startRazorpayForSeller("register");
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kashmir Fresh Mart"
                    value={regStore}
                    onChange={(e) => setRegStore(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Owner Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={regOwner}
                    onChange={(e) => setRegOwner(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit Phone"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="seller@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    District
                  </label>
                  <input
                    type="text"
                    value={regDistrict}
                    onChange={(e) => setRegDistrict(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={regPincode}
                    onChange={(e) => setRegPincode(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Primary Category
                  </label>
                  <select
                    value={regCategory}
                    onChange={(e) => setRegCategory(e.target.value as CategorySlug)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-medium"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[#2874F0]/30 bg-[#EFF6FF] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-[#111827]">
                    One-Time Seller Onboarding Fee: {formatPrice(appConfig.sellerRegistrationFee)}
                  </p>
                  <p className="text-[#4B5563]">
                    Pay via Razorpay to submit your store application for Admin permission.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={rzpLoading}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0C831F] px-5 font-extrabold text-white hover:bg-[#096A19] disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {rzpLoading
                    ? "Opening Razorpay..."
                    : `Pay ${formatPrice(appConfig.sellerRegistrationFee)} & Request Permission`}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <EmailOtpGoogleAuth
                nextPath="/seller"
                title="Seller Sign-In with Google or Email OTP"
                subtitle="Sign in with your registered seller email via Google or 6-digit Email OTP."
                onVerified={(user) => {
                  const cleanEmail = user.email.trim().toLowerCase();
                  const match = sellers.find(
                    (s) => s.email.toLowerCase() === cleanEmail
                  );
                  if (!match) {
                    setSignInError(
                      `No seller account found for "${cleanEmail}". Please register your store or contact ${appConfig.supportPhone}.`
                    );
                    return;
                  }
                  setSignInError("");
                  selectSellerSession(match.id);
                }}
              />

              {signInError && (
                <p className="text-xs font-semibold text-red-600">{signInError}</p>
              )}
            </div>
          )}

          {/* Support Contact Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
            <span>Need help with seller onboarding?</span>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`tel:${appConfig.supportPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1 font-bold text-[#111827] hover:text-[#0C831F]"
              >
                <Phone className="h-3.5 w-3.5 text-[#0C831F]" /> {appConfig.supportPhone}
              </a>
              <a
                href={`https://wa.me/${appConfig.supportWhatsApp}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#0C831F] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Support
              </a>
            </div>
          </div>
        </div>

        <RazorpayCheckoutModal
          open={Boolean(rzpSession?.open)}
          amountInRupees={appConfig.sellerRegistrationFee}
          orderId={rzpSession?.orderId || ""}
          title={`${appConfig.appName} Seller Hub`}
          description={`One-Time Seller Onboarding Fee (${formatPrice(appConfig.sellerRegistrationFee)})`}
          prefillName={regOwner}
          prefillPhone={regPhone}
          prefillEmail={regEmail}
          onSuccess={handleRazorpaySuccess}
          onClose={() => setRzpSession(null)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 space-y-5">
      {/* Top Seller Header */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#EFF6FF] text-[#2874F0]">
              {currentSeller.logoUrl ? (
                <img
                  src={currentSeller.logoUrl}
                  alt={currentSeller.storeName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold text-[#111827]">
                  {currentSeller.storeName}
                </h1>
                {currentSeller.isOfficialVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-extrabold text-[#2874F0]">
                    <BadgeCheck className="h-3.5 w-3.5" /> Official Verified
                  </span>
                )}
                {!isLocked && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      currentSeller.isPaused
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#ECFDF5] text-[#0C831F]"
                    }`}
                  >
                    {currentSeller.isPaused ? "Vacation Paused" : "Store Live"}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B7280]">
                {appConfig.appName} Seller Hub • Owner: {currentSeller.ownerName} •{" "}
                {currentSeller.district} ({currentSeller.pincode})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isLocked && (
              <>
                <Link
                  href={`/shop/${getSellerSlug(currentSeller, sellers)}`}
                  target="_blank"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#096A19]"
                >
                  View My Live Shop → <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/shop/${getSellerSlug(currentSeller, sellers)}`;
                    navigator.clipboard?.writeText(url).catch(() => undefined);
                    setShopCopied(true);
                    setTimeout(() => setShopCopied(false), 2000);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-bold text-[#111827] hover:bg-[#F9FAFB]"
                >
                  {shopCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0C831F]" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#6B7280]" /> Copy Shop Link
                    </>
                  )}
                </button>
              </>
            )}
            {!isLocked && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications((v) => !v)}
                  aria-label="Seller notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]"
                >
                  <Bell className="h-4 w-4" />
                  {(pendingOrdersCount > 0 ||
                    lowStockProducts.length > 0 ||
                    currentSeller.warnings.length > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
                  )}
                </button>
                {showNotifications && (
                  <div className="absolute right-0 top-11 z-40 w-72 rounded-2xl border border-[#E5E7EB] bg-white p-3 text-xs shadow-xl">
                    <p className="font-extrabold text-[#111827]">Store Alerts</p>
                    <div className="mt-2 space-y-1.5 text-[#4B5563]">
                      <p>• Pending orders to pack: <strong>{pendingOrdersCount}</strong></p>
                      <p>• Low-stock products (≤5): <strong>{lowStockProducts.length}</strong></p>
                      <p>• Out-of-stock products: <strong>{outOfStockCount}</strong></p>
                      {currentSeller.warnings.length > 0 && (
                        <p className="font-bold text-amber-700">
                          • {currentSeller.warnings.length} admin warning(s)
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            <a
              href={`https://wa.me/${appConfig.supportWhatsApp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 text-xs font-bold text-[#0C831F] hover:bg-[#ECFDF5]"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Help ({appConfig.supportPhone})
            </a>
            <button
              type="button"
              onClick={() => selectSellerSession("")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" /> Switch / Sign Out
            </button>
          </div>
        </div>

        {/* Status Banners & ₹99 Razorpay Seller Activation Card */}
        {currentSeller.status === "payment_required" && (
          <div className="rounded-2xl border-2 border-[#2874F0]/40 bg-[#EFF6FF]/60 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#2874F0]" />
                <div>
                  <h2 className="text-sm font-extrabold text-[#111827]">
                    Seller Activation Required — One-Time Fee:{" "}
                    {formatPrice(appConfig.sellerRegistrationFee)}
                  </h2>
                  <p className="text-[#4B5563]">
                    Pay {formatPrice(appConfig.sellerRegistrationFee)} via Razorpay to submit your application for Admin approval.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 font-extrabold text-amber-800">
                PAYMENT REQUIRED
              </span>
            </div>

            <button
              type="button"
              disabled={rzpLoading}
              onClick={() => void startRazorpayForSeller("activate_existing")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0C831F] px-5 font-extrabold text-white shadow-sm hover:bg-[#096A19] disabled:opacity-60"
            >
              <QrCode className="h-4 w-4" />
              {rzpLoading
                ? "Opening Razorpay..."
                : `Pay ${formatPrice(appConfig.sellerRegistrationFee)} & Request Permission`}
            </button>
          </div>
        )}

        {currentSeller.status === "pending" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <Clock className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold">
                PENDING APPROVAL ({formatPrice(currentSeller.registrationFeeAmount)} Paid — Awaiting Admin Permission)
              </p>
              <p>
                Payment Ref: <code>{currentSeller.feeTransactionRef}</code> ({currentSeller.feePaymentMethod}).
                Need urgent approval? Contact {appConfig.supportPhone}.
              </p>
            </div>
          </div>
        )}

        {currentSeller.status === "blocked" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <Ban className="h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-extrabold">Account Suspended by Platform Admin</p>
              <p>
                Reason: {currentSeller.blockReason || "Policy violation"}. Contact support at {appConfig.supportPhone}.
              </p>
            </div>
          </div>
        )}
      </div>

      {isLocked ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs space-y-2">
          <p className="text-base font-extrabold text-[#111827]">
            Seller Hub Dashboard Locked
          </p>
          <p className="mx-auto max-w-md text-[#6B7280]">
            {currentSeller.status === "pending"
              ? `Your ${formatPrice(appConfig.sellerRegistrationFee)} payment & seller application have been submitted to Platform Admin. Once approved, your Seller Hub will unlock automatically.`
              : currentSeller.status === "payment_required"
                ? `Complete the one-time ${formatPrice(appConfig.sellerRegistrationFee)} Seller Hub activation payment above to submit your application.`
                : "This seller account is currently suspended or rejected by Platform Admin."}
          </p>
        </div>
      ) : (
        <SellerDashboardWorkspace seller={currentSeller} />
      )}

      <RazorpayCheckoutModal
        open={Boolean(rzpSession?.open)}
        amountInRupees={appConfig.sellerRegistrationFee}
        orderId={rzpSession?.orderId || ""}
        title={`${appConfig.appName} Seller Hub`}
        description={`One-Time Seller Onboarding Fee (${formatPrice(appConfig.sellerRegistrationFee)})`}
        prefillName={currentSeller.ownerName}
        prefillPhone={currentSeller.phone}
        prefillEmail={currentSeller.email}
        onSuccess={handleRazorpaySuccess}
        onClose={() => setRzpSession(null)}
      />
    </div>
  );
}
