"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Star,
  Store,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopByVideoRail } from "@/components/video/ShopByVideoRail";
import {
  buildGenericSellerWindows,
  findSellerBySlug,
  getSellerSlug,
  isEducationalStore,
  JK_STUDY_HUB_WINDOWS,
} from "@/lib/shopWindows";
import type { Product } from "@/types/store";

type SortMode = "featured" | "price-asc" | "price-desc" | "discount";

function sortProducts(items: Product[], sort: SortMode): Product[] {
  const list = [...items];
  if (sort === "price-asc") {
    return list.sort((a, b) => (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0));
  }
  if (sort === "price-desc") {
    return list.sort((a, b) => (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0));
  }
  if (sort === "discount") {
    const disc = (p: Product) => {
      const v = p.variants[0];
      if (!v || v.mrp <= v.price) return 0;
      return (v.mrp - v.price) / v.mrp;
    };
    return list.sort((a, b) => disc(b) - disc(a));
  }
  return list;
}

export default function SellerBrandShopPage() {
  const params = useParams<{ sellerSlug: string }>();
  const sellerSlug = decodeURIComponent(params?.sellerSlug ?? "");
  const { sellers, visibleProducts, coupons, isHydrated } = useStore();

  const [activeWindowId, setActiveWindowId] = useState<string>("all");
  const [activeSubWindowId, setActiveSubWindowId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortMode>("featured");

  const seller = useMemo(
    () => findSellerBySlug(sellers, sellerSlug),
    [sellers, sellerSlug]
  );

  const storeProducts = useMemo(() => {
    if (!seller) return [];
    return visibleProducts.filter((p) => p.sellerId === seller.id);
  }, [seller, visibleProducts]);

  const windows = useMemo(() => {
    if (!seller) return JK_STUDY_HUB_WINDOWS;
    if (isEducationalStore(seller, storeProducts)) {
      return JK_STUDY_HUB_WINDOWS;
    }
    return buildGenericSellerWindows(storeProducts);
  }, [seller, storeProducts]);

  const activeWindow = useMemo(
    () => windows.find((w) => w.id === activeWindowId) ?? windows[0],
    [windows, activeWindowId]
  );

  const activeSubWindow = useMemo(() => {
    if (!activeWindow || activeWindow.subWindows.length === 0) return null;
    return (
      activeWindow.subWindows.find((sw) => sw.id === activeSubWindowId) ??
      activeWindow.subWindows[0]
    );
  }, [activeWindow, activeSubWindowId]);

  const windowCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const w of windows) {
      counts[w.id] = storeProducts.filter(w.match).length;
    }
    return counts;
  }, [windows, storeProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = storeProducts.filter(activeWindow.match);
    if (activeSubWindow) {
      list = list.filter(activeSubWindow.match);
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      );
    }
    return sortProducts(list, sortBy);
  }, [storeProducts, activeWindow, activeSubWindow, searchQuery, sortBy]);

  const handleSelectWindow = (windowId: string) => {
    setActiveWindowId(windowId);
    const nextWin = windows.find((w) => w.id === windowId);
    setActiveSubWindowId(nextWin?.subWindows[0]?.id ?? "");
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-5 px-3 py-6 sm:px-6">
        <div className="h-48 animate-pulse rounded-2xl bg-gray-200" />
        <div className="h-12 animate-pulse rounded-xl bg-gray-200" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  if (!seller || seller.status !== "active" || seller.isPaused) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F4F6] text-[#6B7280]">
            <Store className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#111827]">
            {seller?.isPaused ? "Store Temporarily Paused" : "Store Unavailable"}
          </h1>
          <p className="text-sm text-[#6B7280]">
            {seller?.isPaused
              ? seller.pauseMessage ||
                `${seller.storeName} is temporarily paused by the seller. Please check back shortly.`
              : "This seller store is currently unavailable. Browse other verified stores and categories on Easely."}
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0C831F] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#096A19]"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sectionWindows = windows.filter((w) => w.id !== "all");
  const showOverviewRails = activeWindow.id === "all" && searchQuery.trim() === "";
  const accentColor = seller.shopAccentColor || "#0C831F";
  const pinnedProducts =
    seller.pinnedProductIds && seller.pinnedProductIds.length > 0
      ? storeProducts.filter((p) => seller.pinnedProductIds!.includes(p.id))
      : [];

  const today = new Date().toISOString().slice(0, 10);
  const sellerCoupons = coupons.filter(
    (c) =>
      c.sellerId === seller.id &&
      c.isActive &&
      (!c.expiresAt || c.expiresAt >= today) &&
      (!c.maxUses || (c.usedCount ?? 0) < c.maxUses)
  );

  return (
    <div className="min-h-screen bg-[#F4F6F8] pb-14">
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex max-w-7xl items-center gap-1.5 px-3 py-2 text-xs text-[#6B7280] sm:px-6"
      >
        <Link href="/" className="font-semibold hover:text-[#00796B]">
          Home
        </Link>
        <span>/</span>
        <Link href="/categories" className="font-semibold hover:text-[#00796B]">
          Brand Stores
        </Link>
        <span>/</span>
        <span className="truncate font-bold text-[#111827]">
          {seller.storeName}
        </span>
      </nav>
      {seller.shopAnnouncementEnabled && seller.shopAnnouncement && (
        <div
          className="px-3 py-2 text-center text-xs font-extrabold text-white"
          style={{ backgroundColor: accentColor }}
        >
          {seller.shopAnnouncement}
        </div>
      )}

      {/* Storefront Hero Banner */}
      <section
        className="relative overflow-hidden border-b border-[#E5E7EB] text-white"
        style={{
          background: `linear-gradient(135deg, #0F172A 0%, ${accentColor} 100%)`,
        }}
      >
        {seller.bannerUrl && (
          <img
            src={seller.bannerUrl}
            alt={`${seller.storeName} Banner`}
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="relative mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Easely
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Official Brand Storefront
            </span>
          </div>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            {/* Brand Identity */}
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/30 bg-white text-[#1E3A8A] shadow-lg sm:h-20 sm:w-20">
                {seller.logoUrl ? (
                  <img
                    src={seller.logoUrl}
                    alt={seller.storeName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Store className="h-8 w-8 sm:h-10 sm:w-10" />
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    {seller.storeName}
                  </h1>
                  {seller.isOfficialVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#2874F0] px-2.5 py-0.5 text-xs font-extrabold text-white shadow-sm">
                      <BadgeCheck className="h-3.5 w-3.5" /> Official Verified
                    </span>
                  )}
                </div>

                <p className="max-w-2xl text-xs text-blue-100 sm:text-sm">
                  {seller.bio ||
                    "Official JKBOSE School Book Sets, Spiral Copies, Bestselling Novels & Exam Stationery Store."}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-white/90">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {(seller.rating ?? 4.9).toFixed(1)} Store Rating
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                    {seller.district} ({seller.pincode})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                    <Clock className="h-3.5 w-3.5 text-sky-300" />
                    {seller.dispatchTime ? `${seller.dispatchTime} Dispatch` : "Same Day Dispatch"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                    {storeProducts.length} Live Products
                  </span>
                </div>
              </div>
            </div>

            {/* In-Store Search */}
            <div className="w-full lg:w-80">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search inside ${seller.storeName}...`}
                  className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-10 pr-9 text-xs font-medium text-[#111827] placeholder-[#6B7280] shadow-md focus:outline-none focus:ring-2 focus:ring-[#2874F0] sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear store search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Horizontal Window Tabs */}
      <nav
        aria-label="Store Windows"
        className="sticky top-[57px] z-30 border-b border-[#E5E7EB] bg-white/95 shadow-sm backdrop-blur sm:top-[64px]"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-3 py-2.5 sm:px-6 no-scrollbar">
          {windows.map((win) => {
            const isActive = activeWindow.id === win.id;
            const count = windowCounts[win.id] ?? 0;
            return (
              <button
                key={win.id}
                type="button"
                onClick={() => handleSelectWindow(win.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                  isActive
                    ? "bg-[#111827] text-white shadow-sm"
                    : "bg-[#F4F6F8] text-[#374151] hover:bg-[#E5E7EB]"
                }`}
              >
                <span>{win.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white text-[#6B7280]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-Window Filter Pills */}
        {activeWindow.subWindows.length > 0 && (
          <div className="border-t border-[#F3F4F6] bg-[#FAFAFA]">
            <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-3 py-2 sm:px-6 no-scrollbar">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                Sub-Section:
              </span>
              {activeWindow.subWindows.map((sub) => {
                const subCount = storeProducts
                  .filter(activeWindow.match)
                  .filter(sub.match).length;
                if (subCount === 0 && sub.id !== activeWindow.subWindows[0].id) {
                  return null;
                }
                const isSubActive = activeSubWindow?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveSubWindowId(sub.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                      isSubActive
                        ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                        : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#9CA3AF]"
                    }`}
                  >
                    <span>{sub.label}</span>
                    <span className="text-[10px] opacity-75">({subCount})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
        {sellerCoupons.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-[#C6F0D8] bg-[#E6F9EE] px-4 py-3 text-xs">
            <span className="font-extrabold text-[#00796B]">Store Offers:</span>
            {sellerCoupons.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-bold text-[#111827] shadow-xs"
              >
                <span className="font-mono font-extrabold text-[#00B14F]">
                  {c.code}
                </span>
                <span>
                  {c.discountType === "flat"
                    ? `₹${c.discountValue} OFF`
                    : `${c.discountValue}% OFF`}
                  {c.minOrder > 0 ? ` (Min ₹${c.minOrder})` : ""}
                </span>
              </span>
            ))}
          </div>
        )}
        <div className="mb-6">
          <ShopByVideoRail
            title="Store Video Reels"
            subtitle={`Watch ${seller.storeName} product reels & shop directly`}
            sellerSlug={getSellerSlug(seller, sellers)}
          />
        </div>

        {pinnedProducts.length > 0 && activeWindow.id === "all" && searchQuery.trim() === "" && (
        <section className="mb-8 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#F3F4F6] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
                  Featured by {seller.storeName}
                </h2>
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white"
                style={{ backgroundColor: accentColor }}
              >
                Pinned Picks
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pinnedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {showOverviewRails ? (
          <div className="space-y-8">
            {sectionWindows.map((win) => {
              const items = sortProducts(storeProducts.filter(win.match), sortBy);
              if (items.length === 0) return null;
              return (
                <section
                  key={win.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="mb-4 flex items-end justify-between gap-3 border-b border-[#F3F4F6] pb-3">
                    <div>
                      <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
                        {win.label}
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        {win.description} • {items.length} items
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectWindow(win.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#ECFDF5] px-3 py-1.5 text-xs font-extrabold text-[#0C831F] hover:bg-[#D1FAE5]"
                    >
                      View All <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {items.slice(0, 5).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
              <div>
                <h2 className="text-base font-extrabold text-[#111827]">
                  {activeSubWindow && activeSubWindow.id !== activeWindow.subWindows[0]?.id
                    ? `${activeWindow.label} — ${activeSubWindow.label}`
                    : activeWindow.label}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Showing {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"}
                  {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="shop-sort" className="text-xs font-bold text-[#6B7280]">
                  Sort:
                </label>
                <select
                  id="shop-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs font-bold text-[#111827] focus:border-[#2874F0] focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="discount">Highest Discount</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
                <p className="text-sm font-bold text-[#111827]">
                  No matching items in this section right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    handleSelectWindow("all");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#096A19]"
                >
                  Reset Store Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
