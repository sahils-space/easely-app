"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Box,
  Clock,
  Edit3,
  IndianRupee,
  Package,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  Store,
  Trash2,
  UploadCloud,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { buildProductGallery } from "@/data/productImages";
import { CategorySlug, OrderStatus, Product } from "@/types/store";
import {
  createRazorpayOrder,
  launchLiveRazorpay,
  RazorpayCheckoutModal,
  RazorpaySuccessPayload,
} from "@/components/payments/RazorpayCheckoutModal";
import { BulkCatalogUpload } from "@/components/seller/BulkCatalogUpload";
import { resizeImageToDataUrl } from "@/lib/imageUpload";

type SellerTab = "overview" | "products" | "upload" | "orders" | "payouts";
type SellerOrderFilter =
  | "All"
  | "Pending"
  | "Packed"
  | "Ready to Ship"
  | "Shipped"
  | "Delivered";

export default function SellerHubPage() {
  const {
    sellers,
    products,
    categories,
    orders,
    payoutLedger,
    getEffectiveCommissionPct,
    buySellerHubAndApply,
    submitSellerFeePayment,
    upsertProduct,
    deleteProduct,
    updateOrderStatus,
  } = useStore();

  const [selectedSellerId, setSelectedSellerId] = useState<string>(
    sellers[0]?.id ?? "seller-valleyfresh"
  );
  const [activeTab, setActiveTab] = useState<SellerTab>("overview");
  const [orderFilter, setOrderFilter] = useState<SellerOrderFilter>("All");
  const [showRegister, setShowRegister] = useState(false);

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

  // Product modal state
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pTitle, setPTitle] = useState("");
  const [pBrand, setPBrand] = useState("");
  const [pCat, setPCat] = useState<CategorySlug>("groceries");
  const [pVariant, setPVariant] = useState("500 g");
  const [pPrice, setPPrice] = useState("500");
  const [pMrp, setPMrp] = useState("599");
  const [pStock, setPStock] = useState("25");
  const [pDesc, setPDesc] = useState("");
  const [pImage, setPImage] = useState("");
  const [priceError, setPriceError] = useState<string | null>(null);

  const currentSeller = useMemo(
    () => sellers.find((s) => s.id === selectedSellerId) ?? sellers[0],
    [sellers, selectedSellerId]
  );

  const myProducts = useMemo(
    () => products.filter((p) => p.sellerId === currentSeller?.id),
    [products, currentSeller?.id]
  );

  const myOrders = useMemo(
    () =>
      orders.filter((o) =>
        o.items.some((i) => i.sellerId === currentSeller?.id)
      ),
    [orders, currentSeller?.id]
  );

  const filteredOrders = useMemo(
    () =>
      myOrders.filter((o) =>
        orderFilter === "All" ? true : o.status === orderFilter
      ),
    [myOrders, orderFilter]
  );

  const myPayouts = useMemo(
    () => payoutLedger.filter((p) => p.sellerId === currentSeller?.id),
    [payoutLedger, currentSeller?.id]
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
    currentSeller?.status === "payment_required" ||
    currentSeller?.status === "blocked" ||
    currentSeller?.status === "pending" ||
    currentSeller?.status === "rejected";

  const effectivePct = currentSeller
    ? getEffectiveCommissionPct(currentSeller.id, pCat)
    : 10;
  const numericPrice = Math.max(0, Number(pPrice) || 0);
  const feeAmount = Math.round((numericPrice * effectivePct) / 100);
  const netPreview = Math.max(0, numericPrice - feeAmount);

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
        phone: regPhone || "9876500000",
        email: regEmail || "seller@omnimart.local",
        district: regDistrict,
        pincode: regPincode,
        primaryCategory: regCategory,
        paymentMethod: payMethod,
        transactionRef: payload.razorpay_payment_id,
      });
      setSelectedSellerId(created.id);
      setShowRegister(false);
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

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    void startRazorpayForSeller("register");
  };

  const openCreateProduct = () => {
    if (!currentSeller || isLocked) return;
    setIsNew(true);
    setEditing({
      id: `prod-${Date.now()}`,
      slug: "",
      sellerId: currentSeller.id,
      title: "",
      brand: currentSeller.storeName,
      categorySlug: currentSeller.primaryCategory,
      subcategory: "General",
      description: "",
      highlights: ["Seller verified stock", "Fast dispatch"],
      specs: { Seller: currentSeller.storeName },
      images: [],
      variants: [],
      rating: 4.5,
      reviewCount: 1,
      reviews: [],
      tags: ["trending"],
      quickDelivery: true,
      isActive: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setPTitle("");
    setPBrand(currentSeller.storeName);
    setPCat(currentSeller.primaryCategory);
    setPVariant("1 Unit");
    setPPrice("500");
    setPMrp("599");
    setPStock("25");
    setPDesc("");
    setPImage("");
    setPriceError(null);
  };

  const openEditProduct = (p: Product) => {
    if (isLocked) return;
    setIsNew(false);
    setEditing(p);
    setPTitle(p.title);
    setPBrand(p.brand);
    setPCat(p.categorySlug);
    setPVariant(p.variants[0]?.label ?? "Standard");
    setPPrice(String(p.variants[0]?.price ?? 0));
    setPMrp(String(p.variants[0]?.mrp ?? 0));
    setPStock(String(p.variants[0]?.stock ?? 0));
    setPDesc(p.description);
    setPImage(p.images[0] ?? "");
    setPriceError(null);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !pTitle.trim() || !currentSeller) return;
    const sellNum = Number(pPrice) || 0;
    const mrpNum = Number(pMrp) || 0;
    if (sellNum <= 0 || mrpNum <= 0) {
      setPriceError("Selling Price and MRP must be greater than ₹0.");
      return;
    }
    if (sellNum > mrpNum) {
      setPriceError(
        `Selling Price (${formatPrice(sellNum)}) cannot exceed MRP (${formatPrice(mrpNum)}).`
      );
      return;
    }
    setPriceError(null);
    const cleanSlug =
      editing.slug ||
      `${pTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

    const variants = [...editing.variants];
    const firstVar = {
      id: variants[0]?.id ?? `v-${Date.now()}`,
      label: pVariant.trim() || "Standard",
      price: Math.max(1, Number(pPrice) || 0),
      mrp: Math.max(1, Number(pMrp) || 0),
      stock: Math.max(0, Number(pStock) || 0),
    };
    if (variants.length > 0) variants[0] = firstVar;
    else variants.push(firstVar);

    const images = pImage.trim()
      ? [pImage.trim()]
      : editing.images.length > 0
        ? editing.images
        : buildProductGallery({
            title: pTitle.trim(),
            subtitle: currentSeller.storeName,
            bg1: "#EFF6FF",
            bg2: "#DBEAFE",
            accent: "#2874F0",
            emoji: "📦",
            badge: "SELLER",
          });

    upsertProduct({
      ...editing,
      sellerId: currentSeller.id,
      slug: cleanSlug,
      title: pTitle.trim(),
      brand: pBrand.trim() || currentSeller.storeName,
      categorySlug: pCat,
      description: pDesc.trim() || `${pTitle.trim()} sold by ${currentSeller.storeName}`,
      variants,
      images,
    });
    setEditing(null);
  };

  if (!currentSeller) return null;

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 space-y-5">
      {/* Top Seller Hub Header & Switcher */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2874F0]">
              <Store className="h-6 w-6" />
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
              </div>
              <p className="text-xs text-[#6B7280]">
                {appConfig.appName} Seller Hub • Owner: {currentSeller.ownerName} •{" "}
                {currentSeller.district} ({currentSeller.pincode})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch Demo Seller"
              value={currentSeller.id}
              onChange={(e) => setSelectedSellerId(e.target.value)}
              className="h-9 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] px-3 text-xs font-bold text-[#111827]"
            >
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.storeName} ({s.status.toUpperCase()})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowRegister((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-3.5 text-xs font-extrabold text-white hover:bg-[#096A19]"
            >
              <UserPlus className="h-3.5 w-3.5" /> Buy Seller Hub ({formatPrice(appConfig.sellerRegistrationFee)})
            </button>

            <Link
              href="/admin"
              className="inline-flex h-9 items-center rounded-xl border border-[#E5E7EB] px-3 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
            >
              Super Admin →
            </Link>
          </div>
        </div>

        {/* Status Banners & ₹500 Razorpay Seller Activation Card */}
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
                    Pay securely via Razorpay (UPI / Card / NetBanking) to submit your application to Super Admin.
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2874F0] px-5 font-extrabold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <QrCode className="h-4 w-4" />
              {rzpLoading
                ? "Opening Razorpay..."
                : `Pay ${formatPrice(appConfig.sellerRegistrationFee)} with Razorpay`}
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
                Catalog &amp; order actions unlock as soon as Platform Admin verifies your payment.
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
                Reason: {currentSeller.blockReason || "Policy violation"}. Your
                products are hidden from the storefront until unblocked.
              </p>
            </div>
          </div>
        )}

        {showRegister && (
          <form
            onSubmit={handleRegister}
            className="space-y-3 rounded-2xl border-2 border-[#0C831F]/30 bg-[#ECFDF5]/40 p-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827]">
                  Buy Seller Hub Access — One-Time Fee: {formatPrice(appConfig.sellerRegistrationFee)}
                </h2>
                <p className="text-[#4B5563]">
                  Complete your store details and pay {formatPrice(appConfig.sellerRegistrationFee)} to submit your application to Super Admin.
                </p>
              </div>
              <span className="rounded-full bg-[#0C831F] px-3 py-1 font-extrabold text-white">
                Step 1 &amp; 2
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Store Name *"
                value={regStore}
                onChange={(e) => setRegStore(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <input
                type="text"
                required
                placeholder="Owner Name *"
                value={regOwner}
                onChange={(e) => setRegOwner(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <input
                type="tel"
                placeholder="Phone"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <input
                type="email"
                placeholder="Email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <input
                type="text"
                placeholder="District"
                value={regDistrict}
                onChange={(e) => setRegDistrict(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <input
                type="text"
                placeholder="Pincode"
                value={regPincode}
                onChange={(e) => setRegPincode(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              />
              <select
                value={regCategory}
                onChange={(e) => setRegCategory(e.target.value as CategorySlug)}
                className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={rzpLoading}
                className="h-9 rounded-lg bg-[#2874F0] px-4 font-extrabold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {rzpLoading
                  ? "Opening Razorpay..."
                  : `Pay ${formatPrice(appConfig.sellerRegistrationFee)} with Razorpay`}
              </button>
            </div>
          </form>
        )}
      </div>

      {isLocked ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs space-y-2">
          <p className="text-base font-extrabold text-[#111827]">
            Seller Hub Dashboard Locked
          </p>
          <p className="mx-auto max-w-md text-[#6B7280]">
            {currentSeller.status === "pending"
              ? "Your ₹500 payment & seller application have been submitted to Super Admin. Once approved in /admin, your Seller Hub will unlock automatically."
              : currentSeller.status === "payment_required"
                ? `Complete the one-time ${formatPrice(appConfig.sellerRegistrationFee)} Seller Hub activation payment above to submit your application to Super Admin.`
                : "This seller account is currently suspended or rejected by Platform Admin."}
          </p>
        </div>
      ) : (
        <>
      {/* Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "overview", label: "Seller Overview", icon: IndianRupee },
            { id: "products", label: `My Products (${myProducts.length})`, icon: Box },
            { id: "upload", label: "Upload Catalog", icon: UploadCloud },
            { id: "orders", label: `My Orders (${myOrders.length})`, icon: Package },
            { id: "payouts", label: "Payouts & Warnings", icon: Wallet },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                activeTab === t.id
                  ? "bg-[#111827] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#111827]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Upload Catalog */}
      {activeTab === "upload" && (
        <BulkCatalogUpload
          seller={currentSeller}
          onPublished={() => setActiveTab("products")}
        />
      )}

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Pending Orders", val: String(pendingOrdersCount), sub: "Needs packing/dispatch" },
            { label: "Gross Sales", val: formatPrice(grossSales), sub: `${myOrders.length} orders` },
            { label: "Platform Commission", val: `−${formatPrice(commissionDeducted)}`, sub: "Automated fee" },
            { label: "Net Earnings", val: formatPrice(netEarnings), sub: "Your payout" },
            { label: "Seller Rating", val: `${currentSeller.rating.toFixed(1)} ★`, sub: `${currentSeller.fulfillmentRate}% fulfillment` },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <p className="text-xs font-bold text-[#6B7280]">{k.label}</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{k.val}</p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">{k.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* My Products & Live Margin Calculator */}
      {activeTab === "products" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">
                My Catalog ({myProducts.length} Products)
              </h2>
              <p className="text-xs text-[#6B7280]">
                Includes live automated profit preview based on your commission tier.
              </p>
            </div>
            <button
              type="button"
              disabled={isLocked}
              onClick={openCreateProduct}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#096A19] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Platform Fee</th>
                  <th className="p-3">Your Net Payout</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {myProducts.map((p) => {
                  const v = p.variants[0];
                  const pct = getEffectiveCommissionPct(currentSeller.id, p.categorySlug);
                  const fee = Math.round(((v?.price ?? 0) * pct) / 100);
                  const net = Math.max(0, (v?.price ?? 0) - fee);
                  return (
                    <tr key={p.id}>
                      <td className="p-3 font-bold text-[#111827]">{p.title}</td>
                      <td className="p-3 font-bold">{formatPrice(v?.price ?? 0)}</td>
                      <td className="p-3 text-[#2874F0]">
                        {pct}% ({formatPrice(fee)})
                      </td>
                      <td className="p-3 font-extrabold text-[#0C831F]">
                        {formatPrice(net)}
                      </td>
                      <td className="p-3">{v?.stock ?? 0}</td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => openEditProduct(p)}
                            className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#2874F0] disabled:opacity-40"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => deleteProduct(p.id)}
                            className="rounded-lg border border-[#E5E7EB] p-1.5 text-red-600 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* My Orders */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              ["All", "Pending", "Packed", "Ready to Ship", "Shipped", "Delivered"] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  orderFilter === st
                    ? "bg-[#2874F0] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#6B7280]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
                No orders in this status.
              </div>
            ) : (
              filteredOrders.map((o) => {
                const sellerItems = o.items.filter(
                  (i) => i.sellerId === currentSeller.id
                );
                return (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6F8] pb-2">
                      <div>
                        <span className="font-extrabold text-[#111827]">{o.id}</span>
                        <span className="ml-2 text-[#6B7280]">
                          {o.customerName} • {o.address.town} ({o.address.pincode})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          disabled={isLocked}
                          value={o.status}
                          onChange={(e) =>
                            updateOrderStatus(o.id, e.target.value as OrderStatus)
                          }
                          className="rounded-lg border border-[#E5E7EB] px-2.5 py-1 font-bold"
                        >
                          {["Pending", "Packed", "Ready to Ship", "Shipped", "Delivered"].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 font-bold"
                        >
                          <Printer className="h-3.5 w-3.5" /> Slip
                        </button>
                      </div>
                    </div>

                    {sellerItems.map((i) => (
                      <div key={`${i.productId}-${i.variantId}`} className="flex justify-between">
                        <span>
                          {i.title} ({i.variantLabel}) × {i.quantity}
                        </span>
                        <span className="font-bold">
                          {formatPrice(i.price * i.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Payouts & Warnings */}
      {activeTab === "payouts" && (
        <div className="space-y-5">
          {currentSeller.warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs space-y-1.5">
              <p className="flex items-center gap-1.5 font-extrabold text-amber-900">
                <AlertTriangle className="h-4 w-4" /> Admin Warnings
              </p>
              {currentSeller.warnings.map((w, i) => (
                <p key={i} className="text-amber-800">
                  • {w}
                </p>
              ))}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Gross Amount</th>
                  <th className="p-3">Commission Deducted</th>
                  <th className="p-3">Your Net Payout</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {myPayouts.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-extrabold text-[#111827]">{p.orderId}</td>
                    <td className="p-3">{formatPrice(p.grossAmount)}</td>
                    <td className="p-3 text-[#2874F0]">
                      −{formatPrice(p.platformCommission)} ({p.commissionPct}%)
                    </td>
                    <td className="p-3 font-extrabold text-[#0C831F]">
                      {formatPrice(p.netSellerPayout)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          p.status === "Settled"
                            ? "bg-[#ECFDF5] text-[#0C831F]"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal with Live Margin Calculator */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="text-base font-extrabold text-[#111827]">
                {isNew ? "Add Product" : "Edit Product"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-[#6B7280]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs"
            >
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Category
                </label>
                <select
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value as CategorySlug)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Variant Label
                </label>
                <input
                  type="text"
                  value={pVariant}
                  onChange={(e) => setPVariant(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  MRP (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={pMrp}
                  onChange={(e) => setPMrp(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Stock *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Brand
                </label>
                <input
                  type="text"
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block font-bold text-[#6B7280]">
                  Product Photo (Upload Image or Paste URL)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {pImage && (
                    <img
                      src={pImage}
                      alt="Preview"
                      className="h-12 w-12 rounded-xl border border-[#E5E7EB] object-cover"
                    />
                  )}
                  <label className="cursor-pointer rounded-xl border border-[#2874F0] bg-[#EFF6FF] px-3 py-2 font-bold text-[#2874F0] hover:bg-[#DBEAFE]">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await resizeImageToDataUrl(f);
                        setPImage(dataUrl);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={pImage}
                    onChange={(e) => setPImage(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="h-9 flex-1 min-w-[160px] rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
              </div>

              {priceError && (
                <p className="sm:col-span-2 text-xs font-bold text-red-600">
                  {priceError}
                </p>
              )}

              {/* Live Automated Profit Preview */}
              <div className="sm:col-span-2 rounded-xl border border-[#0C831F]/30 bg-[#ECFDF5] p-3 space-y-1 text-xs">
                <div className="flex justify-between text-[#4B5563]">
                  <span>Selling Price</span>
                  <span className="font-bold text-[#111827]">{formatPrice(numericPrice)}</span>
                </div>
                <div className="flex justify-between text-[#2874F0]">
                  <span>Platform Commission ({effectivePct}%)</span>
                  <span className="font-bold">−{formatPrice(feeAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-[#0C831F]/20 pt-1 text-sm font-extrabold text-[#0C831F]">
                  <span>Your Net Payout</span>
                  <span>{formatPrice(netPreview)}</span>
                </div>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[#E5E7EB] px-4 py-2 font-bold text-[#6B7280]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0C831F] px-5 py-2 font-extrabold text-white"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
      <RazorpayCheckoutModal
        open={Boolean(rzpSession?.open)}
        amountInRupees={appConfig.sellerRegistrationFee}
        orderId={rzpSession?.orderId || ""}
        title={`${appConfig.appName} Seller Hub`}
        description="One-Time Seller Onboarding Fee"
        prefillName={
          rzpSession?.mode === "register" ? regOwner : currentSeller.ownerName
        }
        prefillPhone={
          rzpSession?.mode === "register" ? regPhone : currentSeller.phone
        }
        prefillEmail={
          rzpSession?.mode === "register" ? regEmail : currentSeller.email
        }
        onSuccess={handleRazorpaySuccess}
        onClose={() => setRzpSession(null)}
      />
    </div>
  );
}
