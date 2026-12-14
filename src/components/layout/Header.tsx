"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Clock,
  Gift,
  MapPin,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from "lucide-react";
import { formatPrice, appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    selectedZone,
    cartTotals,
    setCartOpen,
    setLocationModalOpen,
    visibleProducts,
    customer,
    recordSearch,
    platformSettings,
  } = useStore();

  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return visibleProducts
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, visibleProducts]);

  // Dedicated full-bleed / custom top bars handle these screens
  if (
    pathname === "/categories" ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/account")
  ) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    recordSearch(trimmed);
    setIsFocused(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const etaHeadline =
    selectedZone.deliveryType === "quick" ? "15 Minutes" : "30 Minutes";

  return (
    <header className="no-print sticky top-0 z-40 shadow-sm">
      {platformSettings.announcementEnabled && platformSettings.announcementText && (
        <div
          className="px-3 py-1.5 text-center text-[11px] font-extrabold text-white"
          style={{ backgroundColor: platformSettings.primaryColor || "#00B14F" }}
        >
          {platformSettings.announcementText}
        </div>
      )}

      <div
        className="text-white"
        style={{
          background: "linear-gradient(180deg, #00796B 0%, #00695C 100%)",
        }}
      >
        <div className="mx-auto max-w-7xl px-3 pb-3 pt-2.5 sm:px-6">
          {/* Top Row: Easely Brand + ETA / Pin Location (Left) & Frosted Circular Icons (Right) */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <Link
                href="/"
                className="inline-flex items-center gap-2 focus:outline-none"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/95 p-0.5 shadow-xs">
                  <img
                    src={appConfig.logoUrl}
                    alt={platformSettings.appName}
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="text-lg font-black tracking-tight text-white sm:text-xl">
                  {platformSettings.appName}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="flex min-w-0 items-center gap-1.5 text-left focus:outline-none"
              >
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  <Clock className="h-3 w-3 shrink-0 text-white" />
                  {etaHeadline}
                </span>
                <span className="flex max-w-[195px] items-center gap-0.5 text-xs font-medium text-white/90 sm:max-w-sm">
                  <MapPin className="h-3 w-3 shrink-0 text-[#E0F7FA]" />
                  <span className="truncate">
                    {selectedZone.town} {selectedZone.pincode} ·{" "}
                    {selectedZone.district}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/80" />
                </span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/"
                className="hidden rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 md:inline-flex"
              >
                Home
              </Link>
              <Link
                href="/categories"
                className="hidden rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 md:inline-flex"
              >
                Categories
              </Link>
              <Link
                href="/orders"
                className="hidden rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 md:inline-flex"
              >
                Orders
              </Link>
              <Link
                href="/seller"
                className="hidden items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 md:inline-flex"
              >
                <Store className="h-3.5 w-3.5" /> Sell
              </Link>

              {/* Circular Frosted Gift / Offers Button */}
              <Link
                href="/categories?sort=discount"
                aria-label="Offers & Deals"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                <Gift className="h-4 w-4" />
              </Link>

              {/* Circular Frosted Profile / Account Button */}
              <Link
                href="/account"
                aria-label="Account"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                <User className="h-4 w-4" />
                {customer.isLoggedIn && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#00B14F] ring-2 ring-[#00796B]" />
                )}
              </Link>

              {/* Desktop Cart Pill */}
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="hidden items-center gap-1.5 rounded-full bg-[#00B14F] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#009944] md:inline-flex"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartTotals.itemCount > 0 ? (
                  <span>
                    {cartTotals.itemCount} • {formatPrice(cartTotals.total)}
                  </span>
                ) : (
                  <span>Cart</span>
                )}
              </button>
            </div>
          </div>

          {/* Full-Width White Rounded Search Bar */}
          <div className="relative mt-2.5">
            <form onSubmit={handleSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00796B]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setTimeout(() => setIsFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search "Groceries, Books, Earbuds..."'
                className="h-11 w-full rounded-xl bg-white pl-10 pr-10 text-sm font-medium text-[#111827] placeholder-[#6B7280] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#00B14F]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>

            {isFocused && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white text-[#111827] shadow-xl">
                {suggestions.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={() => recordSearch(p.title)}
                    className="flex items-center gap-3 border-b border-[#F3F4F6] px-4 py-2.5 last:border-b-0 hover:bg-[#F7F8FA]"
                  >
                    <img
                      src={p.images[0]}
                      alt={p.title}
                      className="h-9 w-9 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#111827]">
                        {p.title}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        {p.brand} • {p.subcategory}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#00B14F]">
                      {formatPrice(p.variants[0]?.price ?? 0)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 3-Item Compact White Trust Strip */}
          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/95 sm:justify-start sm:gap-6">
            <span className="inline-flex items-center gap-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                <Check className="h-2.5 w-2.5 text-white" />
              </span>
              Loved by Locals
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                <Check className="h-2.5 w-2.5 text-white" />
              </span>
              Genuine Products
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                <Check className="h-2.5 w-2.5 text-white" />
              </span>
              Fast Delivery
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
