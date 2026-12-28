"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  Box,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flag,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  X,
  Zap,
  ZoomIn,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";
import { ProductRail } from "@/components/home/ProductRail";
import { ShopByVideoRail } from "@/components/video/ShopByVideoRail";
import { ProductQnaSection } from "@/components/product/ProductQnaSection";
import { ReportReason } from "@/types/store";

export function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const {
    visibleProducts,
    categories,
    zones,
    selectedZone,
    cart,
    addToCart,
    updateCartQty,
    customer,
    toggleWishlist,
    recordRecentlyViewed,
    subscribedNotifyIds,
    requestBackInStockNotify,
    getSellerById,
    userOrders,
    addProductReview,
    submitReport,
  } = useStore();

  const product = useMemo(
    () => visibleProducts.find((p) => p.slug === slug),
    [visibleProducts, slug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => product?.variants[0]?.id ?? ""
  );
  const [zoomOpen, setZoomOpen] = useState(false);
  const [notifyFeedback, setNotifyFeedback] = useState<string | null>(null);
  const [notifyLoading, setNotifyLoading] = useState(false);
  const swipeStartXRef = React.useRef<number | null>(null);
  const [pinInput, setPinInput] = useState(selectedZone.pincode);
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("Fake/Counterfeit");
  const [reportNotes, setReportNotes] = useState("");
  const [reportDoneId, setReportDoneId] = useState<string | null>(null);
  const [is3dMode, setIs3dMode] = useState(false);
  const [dragTilt, setDragTilt] = useState({ rx: 6, ry: -12 });
  const [isDragging, setIsDragging] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revDone, setRevDone] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (product) {
      recordRecentlyViewed(product.id);
    }
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#111827]">Product not found</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          This item may have been removed or is currently unavailable.
        </p>
        <Link
          href="/categories"
          className="mt-4 inline-block rounded-xl bg-[#0C831F] px-5 py-2.5 text-sm font-bold text-white"
        >
          Explore Catalog
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === product.categorySlug);
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const cartItem = cart.find(
    (i) => i.productId === product.id && i.variantId === activeVariant.id
  );
  const qtyInCart = cartItem?.quantity ?? 0;

  const savings = Math.max(0, activeVariant.mrp - activeVariant.price);
  const discountPct =
    activeVariant.mrp > activeVariant.price
      ? Math.round((savings / activeVariant.mrp) * 100)
      : 0;
  const isWishlisted = customer.wishlist.includes(product.id);

  const seller = getSellerById(product.sellerId);
  const relatedProducts = visibleProducts.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  );
  const moreToExplore = visibleProducts
    .filter((p) => p.categorySlug !== product.categorySlug)
    .slice(0, 10);
  const recentlyViewed = customer.recentlyViewed
    .map((id) => visibleProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .filter((p) => p.id !== product.id);

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const match = zones.find((z) => z.pincode === pinInput.trim() && z.isServiceable);
    if (match) {
      setPinStatus(
        `Deliverable to ${match.town} (${match.district}) in ${match.etaText}`
      );
    } else {
      setPinStatus("Standard 2–4 day courier available for this pincode.");
    }
  };

  const handleBuyNow = () => {
    if (qtyInCart === 0) {
      addToCart(product.id, activeVariant.id, 1);
    }
    router.push("/checkout");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-3 py-4 sm:px-6 sm:py-6">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1 text-xs text-[#6B7280]"
      >
        <Link href="/" className="hover:text-[#0C831F]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {category && (
          <>
            <Link
              href={`/categories?cat=${category.slug}`}
              className="hover:text-[#0C831F]"
            >
              {category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="text-[#6B7280]">{product.subcategory}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-semibold text-[#111827] max-w-[200px] sm:max-w-md">
          {product.title}
        </span>
      </nav>

      {/* Main 2-Column Flipkart/Amazon PDP */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Image Gallery + Interactive 3D View */}
        <div className="lg:col-span-5 space-y-3">
          <div
            onPointerDown={(e) => {
              if (!is3dMode) return;
              setIsDragging(true);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!is3dMode) return;
              if (isDragging || e.pointerType === "mouse") {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                setDragTilt({ rx: -y * 28, ry: x * 34 });
              }
            }}
            onPointerUp={() => setIsDragging(false)}
            onPointerLeave={() => setIsDragging(false)}
            onTouchStart={(e) => {
              if (is3dMode || product.images.length <= 1) return;
              swipeStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (is3dMode || product.images.length <= 1 || swipeStartXRef.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - swipeStartXRef.current;
              swipeStartXRef.current = null;
              if (Math.abs(dx) > 40) {
                setSelectedImageIdx((prev) =>
                  dx < 0
                    ? (prev + 1) % product.images.length
                    : (prev - 1 + product.images.length) % product.images.length
                );
              }
            }}
            className={`relative aspect-square overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white ${
              is3dMode ? "cursor-grab active:cursor-grabbing touch-none bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF]" : ""
            }`}
          >
            <img
              src={product.images[selectedImageIdx] ?? product.images[0]}
              alt={product.title}
              onError={(e) => {
                e.currentTarget.src = "/images/products/kashmiri-red-apples.jpg";
              }}
              style={
                is3dMode
                  ? {
                      transform: `perspective(900px) rotateX(${dragTilt.rx}deg) rotateY(${dragTilt.ry}deg) scale(0.92)`,
                      filter: `drop-shadow(${-dragTilt.ry * 0.6}px ${18 + dragTilt.rx * 0.4}px 22px rgba(15,23,42,0.22))`,
                    }
                  : undefined
              }
              className="h-full w-full object-contain p-3 transition-transform duration-150 ease-out select-none"
              draggable={false}
            />

            <button
              type="button"
              onClick={() => {
                setIs3dMode((v) => !v);
                setDragTilt({ rx: 6, ry: -12 });
              }}
              aria-pressed={is3dMode}
              className={`absolute top-3 right-3 flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold shadow-xs transition ${
                is3dMode
                  ? "border-[#2874F0] bg-[#2874F0] text-white"
                  : "border-[#E5E7EB] bg-white/95 text-[#111827] hover:bg-white"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              {is3dMode ? "Exit 3D" : "3D View"}
            </button>

            {is3dMode && (
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[#111827]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                Drag / move to inspect in 3D
              </span>
            )}

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom image"
              className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-[#111827] shadow-xs hover:bg-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
              Zoom
            </button>

            {product.images.length > 1 && (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-xs">
                {product.images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View image ${idx + 1}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      selectedImageIdx === idx
                        ? "w-4 bg-white"
                        : "w-1.5 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {product.images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSelectedImageIdx(i)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1 transition ${
                  selectedImageIdx === i
                    ? "border-[#0C831F]"
                    : "border-[#E5E7EB] opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.title} view ${i + 1}`}
                  className="h-full w-full object-cover rounded-lg"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Buy Box & Specs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2874F0]">
                  {product.brand}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-[#111827] sm:text-2xl">
                  {product.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isWishlisted
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-[#E5E7EB] text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`}
                />
                {isWishlisted ? "Saved" : "Wishlist"}
              </button>
            </div>

            {/* Rating */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#0C831F] px-2 py-0.5 text-xs font-bold text-white">
                {product.rating.toFixed(1)} <Star className="h-3 w-3 fill-white" />
              </span>
              <span className="text-xs font-medium text-[#6B7280]">
                {product.reviewCount.toLocaleString("en-IN")} Ratings & Reviews
              </span>
              {product.deliveryType === "free" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F9EE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#00796B]">
                  Free Delivery
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B5563]">
                  Standard Delivery · Free above ₹1,299
                </span>
              )}
              {product.quickDelivery && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#0C831F]">
                  <Clock className="h-3 w-3" /> Fast Dispatch
                </span>
              )}
            </div>

            {/* Price Block */}
            <div className="rounded-xl bg-[#F4F6F8] p-3.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
                  {formatPrice(activeVariant.price)}
                </span>
                {activeVariant.mrp > activeVariant.price && (
                  <>
                    <span className="text-sm text-[#6B7280] line-through">
                      {formatPrice(activeVariant.mrp)}
                    </span>
                    <span className="rounded-md bg-[#2874F0] px-2 py-0.5 text-xs font-extrabold text-white">
                      Save {formatPrice(savings)} ({discountPct}% OFF)
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#6B7280]">
                Inclusive of all taxes •{" "}
                {activeVariant.stock > 0 ? (
                  <span className="font-semibold text-[#0C831F]">
                    In Stock ({activeVariant.stock} units available)
                  </span>
                ) : (
                  <span className="font-semibold text-red-600">Out of Stock</span>
                )}
              </p>
            </div>

            {/* Variant Selector */}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                Select Variant / Pack Size
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-xl border px-3.5 py-2 text-left transition ${
                        selected
                          ? "border-[#0C831F] bg-[#ECFDF5] ring-1 ring-[#0C831F]"
                          : "border-[#E5E7EB] bg-white hover:border-[#0C831F]/60"
                      }`}
                    >
                      <div className="text-xs font-bold text-[#111827]">{v.label}</div>
                      <div className="text-[11px] font-semibold text-[#0C831F]">
                        {formatPrice(v.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              {activeVariant.stock <= 0 ? (
                <div className="flex flex-1 flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={notifyLoading || subscribedNotifyIds.includes(product.id)}
                    onClick={async () => {
                      setNotifyLoading(true);
                      const res = await requestBackInStockNotify(product.id);
                      setNotifyFeedback(res.message);
                      setNotifyLoading(false);
                    }}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold transition ${
                      subscribedNotifyIds.includes(product.id)
                        ? "border border-[#00B14F]/30 bg-[#E6F9EE] text-[#00796B]"
                        : "bg-[#00796B] text-white hover:bg-[#00695C]"
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                    {subscribedNotifyIds.includes(product.id)
                      ? "Notify Me Enabled ✓"
                      : notifyLoading
                        ? "Saving Alert..."
                        : "Notify Me When Back in Stock"}
                  </button>
                  {notifyFeedback && (
                    <p className="text-[11px] font-bold text-[#00796B]">
                      {notifyFeedback}
                    </p>
                  )}
                </div>
              ) : qtyInCart === 0 ? (
                <button
                  type="button"
                  onClick={() => addToCart(product.id, activeVariant.id, 1)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#0C831F] bg-[#ECFDF5] py-3 text-sm font-extrabold text-[#0C831F] transition hover:bg-[#0C831F] hover:text-white"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </button>
              ) : (
                <div className="flex flex-1 items-center justify-between rounded-xl bg-[#0C831F] px-4 py-2 text-white">
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(product.id, activeVariant.id, qtyInCart - 1)
                    }
                    className="rounded-lg p-1.5 hover:bg-[#096A19]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-extrabold">
                    {qtyInCart} in Cart
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(product.id, activeVariant.id, qtyInCart + 1)
                    }
                    className="rounded-lg p-1.5 hover:bg-[#096A19]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={activeVariant.stock <= 0}
                onClick={handleBuyNow}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF9900] py-3 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#F59E0B] disabled:opacity-50"
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </button>
            </div>

            {/* Pincode Delivery ETA Check */}
            <div className="border-t border-[#E5E7EB] pt-4">
              <form onSubmit={handlePinCheck} className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                  <MapPin className="h-4 w-4 text-[#2874F0]" />
                  Delivery Check:
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                  className="h-9 w-28 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-bold text-[#111827] focus:border-[#0C831F] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#2874F0] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                >
                  Check
                </button>
              </form>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#0C831F]">
                <Truck className="h-3.5 w-3.5" />
                {pinStatus ?? "Fast Dispatch Available · Pan-India & J&K"}
              </p>
            </div>

            {/* Seller Badge & Report Product / Seller */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {seller ? (
                  <Link
                    href={`/shop/${getSellerSlug(seller)}`}
                    className="inline-flex items-center gap-1.5 font-bold text-[#111827] hover:text-[#2874F0] hover:underline"
                  >
                    {seller.logoUrl ? (
                      <img
                        src={seller.logoUrl}
                        alt={seller.storeName}
                        className="h-5 w-5 rounded-full border border-[#E5E7EB] object-cover"
                      />
                    ) : (
                      <Store className="h-4 w-4 text-[#2874F0]" />
                    )}
                    Sold by {seller.storeName}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#111827]">
                    <Store className="h-4 w-4 text-[#6B7280]" />
                    Sold by {appConfig.appName}
                  </span>
                )}
                {product.returnPolicy && (
                  <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#0C831F]">
                    {product.returnPolicy}
                  </span>
                )}
                {seller?.isOfficialVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2874F0]">
                    <BadgeCheck className="h-3.5 w-3.5" /> Official Verified
                  </span>
                )}
                <span className="rounded bg-[#F4F6F8] px-2 py-0.5 text-[11px] font-bold text-[#111827]">
                  {(seller?.rating ?? 4.8).toFixed(1)}★ Seller
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setReportDoneId(null);
                  setReportOpen(true);
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#6B7280] hover:text-red-600"
              >
                <Flag className="h-3.5 w-3.5" /> Report this item / seller
              </button>
            </div>
          </div>

          {/* Description & Highlights */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Product Highlights
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                {product.description}
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs font-medium text-[#111827]"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0C831F]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Specifications Table */}
            <div className="border-t border-[#E5E7EB] pt-4">
              <h2 className="mb-2.5 text-base font-extrabold text-[#111827]">
                Specifications
              </h2>
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {Object.entries(product.specs).map(([k, v]) => (
                      <tr key={k}>
                        <th className="w-2/5 bg-[#F4F6F8] px-3.5 py-2.5 font-semibold text-[#6B7280]">
                          {k}
                        </th>
                        <td className="px-3.5 py-2.5 font-medium text-[#111827]">
                          {v}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Verified Customer Reviews */}
            <div className="border-t border-[#E5E7EB] pt-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#111827]">
                  Verified Customer Reviews ({product.reviewCount})
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0C831F]">
                  <ShieldCheck className="h-4 w-4" /> {product.rating.toFixed(1)}★ • 100% Genuine Buyers
                </span>
              </div>

              {customer.isLoggedIn &&
                userOrders.some(
                  (o) =>
                    o.status === "Delivered" &&
                    o.items.some((i) => i.productId === product.id)
                ) && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!revComment.trim()) return;
                      setRevSubmitting(true);
                      try {
                        const res = await fetch("/api/reviews", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            productId: product.id,
                            authorName: customer.name || "Verified Buyer",
                            rating: revRating,
                            title: revTitle.trim(),
                            comment: revComment.trim(),
                          }),
                        });
                        const d = (await res.json()) as {
                          ok?: boolean;
                          review?: {
                            id: string;
                            authorName: string;
                            rating: number;
                            title: string;
                            comment: string;
                            verifiedPurchase: boolean;
                            createdAt: string;
                          };
                          rating?: number;
                          reviewCount?: number;
                        };
                        if (d.ok && d.review && d.rating && d.reviewCount) {
                          addProductReview(
                            product.id,
                            d.review,
                            d.rating,
                            d.reviewCount
                          );
                          setRevTitle("");
                          setRevComment("");
                          setRevDone(true);
                        }
                      } finally {
                        setRevSubmitting(false);
                      }
                    }}
                    className="mb-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs space-y-2"
                  >
                    <p className="font-extrabold text-[#111827]">
                      Write a Verified Review
                    </p>
                    {revDone && (
                      <p className="font-bold text-[#00B14F]">
                        Thank you! Your review is live.
                      </p>
                    )}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRevRating(star)}
                          className={`rounded px-2 py-1 font-bold ${
                            star <= revRating
                              ? "bg-[#FF9900] text-white"
                              : "bg-white text-[#6B7280] border border-[#E5E7EB]"
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Review title (optional)"
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5"
                    />
                    <textarea
                      rows={2}
                      placeholder="Share your experience with this product..."
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white p-2"
                    />
                    <button
                      type="submit"
                      disabled={revSubmitting}
                      className="h-8 rounded-lg bg-[#00796B] px-3 font-extrabold text-white"
                    >
                      {revSubmitting ? "Posting..." : "Post Review"}
                    </button>
                  </form>
                )}
              {product.reviews.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Rated {product.rating.toFixed(1)}★ across {product.reviewCount} verified orders.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {product.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#111827]">
                          {rev.title}
                        </span>
                        <span className="rounded bg-[#0C831F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {rev.rating}★
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#4B5563]">{rev.comment}</p>
                      <p className="mt-1.5 text-[11px] text-[#6B7280]">
                        {rev.authorName} • Verified Purchase • {rev.createdAt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ProductQnaSection product={product} />

      {/* Endless Discovery Below */}
      <div className="space-y-8 border-t border-[#E5E7EB] pt-6">
        <ShopByVideoRail
          title="Watch Product Video"
          subtitle={`See ${product.title} in action`}
          productId={product.id}
        />

        <ProductRail
          title="Related Products"
          subtitle={`More in ${category?.name ?? product.subcategory}`}
          href={`/categories?cat=${product.categorySlug}`}
          products={relatedProducts}
        />

        <ProductRail
          title="More Products to Explore"
          subtitle="Popular picks across other categories"
          href="/categories"
          products={moreToExplore}
        />

        {recentlyViewed.length > 0 && (
          <ProductRail
            title="Recently Viewed"
            subtitle="Pick up where you left off"
            href="/categories"
            products={recentlyViewed}
          />
        )}
      </div>

      {/* Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <img
            src={product.images[selectedImageIdx] ?? product.images[0]}
            alt={product.title}
            className="max-h-[88vh] max-w-full rounded-2xl bg-white p-2 object-contain"
          />
        </div>
      )}

      {/* Report Product / Seller Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report Product or Seller"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                <Flag className="h-4 w-4 text-red-600" /> Report Product / Seller
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="text-[#6B7280]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {reportDoneId ? (
              <div className="space-y-3 py-2">
                <p className="font-bold text-[#0C831F]">
                  Report {reportDoneId} submitted! Our Trust & Safety team will review it in Super Admin Hub.
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="w-full rounded-xl bg-[#111827] py-2 font-bold text-white"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const rpt = submitReport({
                    productId: product.id,
                    reason: reportReason,
                    notes: reportNotes,
                  });
                  if (rpt) {
                    setReportDoneId(rpt.id);
                    setReportNotes("");
                  }
                }}
                className="space-y-3"
              >
                <p className="text-[#6B7280]">
                  Reporting <span className="font-bold text-[#111827]">{product.title}</span> by{" "}
                  <span className="font-bold text-[#111827]">{seller?.storeName}</span>
                </p>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as ReportReason)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  >
                    <option value="Fake/Counterfeit">Fake / Counterfeit</option>
                    <option value="Wrong Price">Wrong Price / MRP Mismatch</option>
                    <option value="Damaged/Expired">Damaged / Expired</option>
                    <option value="Misbehavior">Seller Misbehavior</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">Details</label>
                  <textarea
                    required
                    rows={3}
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                    placeholder="Describe the issue..."
                    className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-xl border border-[#E5E7EB] px-4 py-2 font-bold text-[#6B7280]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-red-600 px-4 py-2 font-extrabold text-white hover:bg-red-700"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
