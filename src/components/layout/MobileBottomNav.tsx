"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatPrice } from "@/config/appConfig";
import {
  ArrowRight,
  Grid2X2,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";

export function MobileBottomNav() {
  const pathname = usePathname();
  const {
    cartTotals,
    setCartOpen,
    categories,
    coupons,
    sellers,
    visibleProducts,
    userOrders,
    applyCoupon,
    platformSettings,
  } = useStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [badgePopKey, setBadgePopKey] = useState(0);
  const prevCountRef = useRef(cartTotals.itemCount);

  useEffect(() => {
    if (cartTotals.itemCount > prevCountRef.current) {
      setBadgePopKey((k) => k + 1);
    }
    prevCountRef.current = cartTotals.itemCount;
  }, [cartTotals.itemCount]);

  // Hide floating customer controls inside /admin, /seller, and /checkout
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/seller") ||
    pathname.startsWith("/checkout")
  ) {
    return null;
  }

  const today = new Date().toISOString().slice(0, 10);
  const activeCoupon = coupons.find(
    (c) =>
      c.isActive &&
      (!c.expiresAt || c.expiresAt >= today) &&
      (!c.maxUses || (c.usedCount ?? 0) < c.maxUses)
  );
  const officialStores = sellers.filter(
    (s) => s.status === "active" && !s.isPaused && (s.isOfficialVerified || s.pinnedToHomepage)
  );
  const activeOrdersCount = userOrders.filter(
    (o) => !["Delivered", "Cancelled", "Returned"].includes(o.status)
  ).length;

  const handlePromoTap = () => {
    if (!activeCoupon) return;
    navigator.clipboard?.writeText(activeCoupon.code).catch(() => undefined);
    const res = applyCoupon(activeCoupon.code);
    setPromoMsg(res.ok ? `${activeCoupon.code} applied!` : `Code ${activeCoupon.code} copied!`);
    setTimeout(() => setPromoMsg(null), 2200);
  };

  return (
    <>
      {/* Floating Mobile Controls: Centered Categories Pill + Bottom-Right Cart/Orders FAB */}
      <div
        className={`no-print fixed left-0 right-0 z-40 flex items-center justify-center px-4 pointer-events-none ${
          activeCoupon ? "bottom-11" : "bottom-4"
        }`}
      >
        {/* Centered Floating Bright-Green Categories Pill */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#00B14F] px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-[#00B14F]/30 transition hover:bg-[#009944] active:scale-95"
        >
          <Grid2X2 className="h-4 w-4" />
          <span>Categories</span>
        </button>

        {/* Bottom-Right Floating Bright-Green Circular Cart / Orders FAB */}
        <div className="pointer-events-auto absolute right-4 flex items-center gap-2">
          {cartTotals.itemCount > 0 ? (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Cart"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#00B14F] text-white shadow-lg shadow-[#00B14F]/30 transition hover:bg-[#009944] active:scale-95"
            >
              <ShoppingBag className="h-5 w-5" />
              <span
                key={badgePopKey}
                className="animate-badge-pop absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111827] px-1 text-[10px] font-extrabold text-white ring-2 ring-white"
              >
                {cartTotals.itemCount}
              </span>
            </button>
          ) : (
            <Link
              href="/orders"
              aria-label="My Orders"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#00B14F] text-white shadow-lg shadow-[#00B14F]/30 transition hover:bg-[#009944] active:scale-95"
            >
              <Package className="h-5 w-5" />
              {activeOrdersCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1E88E5] px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                  {activeOrdersCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>

      {/* Floating Emerald Mini-Cart Bar */}
      {cartTotals.itemCount > 0 && (
        <div
          className={`no-print pointer-events-none fixed left-0 right-0 z-30 flex justify-center px-4 ${
            activeCoupon ? "bottom-24" : "bottom-16"
          }`}
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="animate-slide-up pointer-events-auto flex items-center gap-2.5 rounded-full bg-[#00796B] px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-[#00796B]/30 transition hover:bg-[#00695C] active:scale-95"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>
              View Cart · {cartTotals.itemCount} item
              {cartTotals.itemCount === 1 ? "" : "s"} ·{" "}
              {formatPrice(cartTotals.total)}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Sticky Light-Mint (#E6F9EE) Bottom Promo Bar */}
      {activeCoupon && (
        <div className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[#C6F0D8] bg-[#E6F9EE] px-3 py-1.5">
          <button
            type="button"
            onClick={handlePromoTap}
            className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2 text-center text-[11px] font-extrabold text-[#00796B]"
          >
            <Tag className="h-3.5 w-3.5 shrink-0 text-[#00B14F]" />
            <span className="truncate">
              {promoMsg ||
                `${
                  activeCoupon.discountType === "percent"
                    ? `${activeCoupon.discountValue}%${
                        activeCoupon.maxDiscount
                          ? ` upto ₹${activeCoupon.maxDiscount}`
                          : ""
                      } off`
                    : `Flat ₹${activeCoupon.discountValue} off`
                } | USE ${activeCoupon.code}`}
            </span>
            <span className="shrink-0 rounded-full bg-[#00B14F] px-2 py-0.5 text-[10px] font-extrabold text-white">
              TAP
            </span>
          </button>
        </div>
      )}

      {/* Categories Drawer / Sheet */}
      {menuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#F3F4F6] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#111827]">
                  Browse Categories
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Quick essentials &amp; verified brand stores
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close Categories"
                className="rounded-full bg-[#F7F8FA] p-2 text-[#6B7280] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[62vh] space-y-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2.5">
                {(() => {
                  const gCount = visibleProducts.filter(
                    (p) => p.categorySlug === "groceries"
                  ).length;
                  const gSoon = !platformSettings.groceriesEnabled && gCount === 0;
                  const ordered = gSoon
                    ? [
                        ...categories.filter((c) => c.slug !== "groceries"),
                        ...categories.filter((c) => c.slug === "groceries"),
                      ]
                    : categories;
                  return ordered.map((cat) => {
                    const count = visibleProducts.filter(
                      (p) => p.categorySlug === cat.slug
                    ).length;
                    if (cat.slug === "groceries" && gSoon) {
                      return (
                        <div
                          key={cat.id}
                          aria-disabled="true"
                          className="flex cursor-not-allowed items-center gap-2.5 rounded-2xl border border-[#F3F4F6] bg-[#F7F8FA] p-3 opacity-70"
                        >
                          <span className="text-2xl">{cat.icon}</span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-[#6B7280]">
                              {cat.shortName}
                            </p>
                            <span className="inline-block rounded-full bg-[#FFF3E0] px-1.5 py-0.5 text-[9px] font-extrabold text-[#B45309]">
                              Coming Soon
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <Link
                        key={cat.id}
                        href={`/categories?cat=${cat.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-2xl border border-[#F3F4F6] bg-[#F7F8FA] p-3 transition hover:border-[#00B14F] hover:bg-[#E6F9EE]/40"
                      >
                        <span className="text-2xl">{cat.icon}</span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#111827]">
                            {cat.shortName}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {count} items
                          </p>
                        </div>
                      </Link>
                    );
                  });
                })()}
              </div>

              {officialStores.length > 0 && (
                <div className="space-y-2 border-t border-[#F3F4F6] pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827]">
                    <Sparkles className="h-3.5 w-3.5 text-[#00B14F]" /> Official
                    Brand Stores
                  </p>
                  <div className="space-y-2">
                    {officialStores.map((store) => (
                      <Link
                        key={store.id}
                        href={`/shop/${getSellerSlug(store, sellers)}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center justify-between rounded-2xl border border-[#F3F4F6] bg-[#EAF2FF]/60 px-3.5 py-2.5 text-xs font-bold text-[#111827] hover:border-[#1E88E5]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Store className="h-4 w-4 text-[#1E88E5]" />
                          {store.storeName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#1E88E5]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/categories"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 items-center justify-center rounded-xl bg-[#00B14F] text-xs font-extrabold text-white"
                >
                  All Categories
                </Link>
                <Link
                  href="/orders"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-xs font-extrabold text-[#111827]"
                >
                  My Orders
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
