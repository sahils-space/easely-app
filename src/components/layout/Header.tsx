"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Clock,
  MapPin,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function Header() {
  const router = useRouter();
  const {
    selectedZone,
    cartTotals,
    setCartOpen,
    setLocationModalOpen,
    visibleProducts,
    categories,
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

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
      {platformSettings.announcementEnabled && platformSettings.announcementText && (
        <div
          className="px-3 py-1.5 text-center text-[11px] font-extrabold text-white"
          style={{ backgroundColor: platformSettings.primaryColor || "#0C831F" }}
        >
          {platformSettings.announcementText}
        </div>
      )}
      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        {/* Top Row: Brand + Location ETA + Desktop Nav */}
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Left: Brand & Location */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 focus:outline-none"
            >
              <img
                src={appConfig.logoUrl}
                alt={platformSettings.appName}
                className="h-9 w-9 rounded-xl object-contain"
              />
              <div className="hidden sm:block">
                <div className="text-lg font-extrabold tracking-tight text-[#111827]">
                  {platformSettings.appName}
                </div>
                <div className="-mt-1 text-[10px] font-medium text-[#6B7280]">
                  {platformSettings.tagline}
                </div>
              </div>
            </Link>

            <div className="h-7 w-px bg-[#E5E7EB] hidden sm:block" />

            {/* Zepto/Blinkit Location & ETA Trigger */}
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-[#F4F6F8]"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#0C831F]">
                {selectedZone.deliveryType === "quick" ? (
                  <Clock className="h-4 w-4" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-xs font-bold text-[#111827]">
                  <span className="truncate">
                    {selectedZone.deliveryType === "quick"
                      ? `Delivery in ${selectedZone.etaText}`
                      : selectedZone.etaText}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </div>
                <p className="truncate text-[11px] text-[#6B7280]">
                  {selectedZone.town} {selectedZone.pincode} • {selectedZone.district}
                </p>
              </div>
            </button>
          </div>

          {/* Center: Desktop Live Search */}
          <div className="relative hidden flex-1 max-w-xl md:block">
            <form onSubmit={handleSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setTimeout(() => setIsFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search groceries, electronics, books on ${appConfig.appName}...`}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-10 pr-9 text-sm text-[#111827] placeholder-[#6B7280] transition focus:border-[#0C831F] focus:bg-white focus:outline-none"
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

            {/* Instant Search Dropdown */}
            {isFocused && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xl">
                {query.trim() ? (
                  suggestions.length > 0 ? (
                    <div className="divide-y divide-[#F4F6F8]">
                      {suggestions.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onClick={() => {
                            recordSearch(p.title);
                            setIsFocused(false);
                          }}
                          className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-[#F4F6F8]"
                        >
                          <img
                            src={p.images[0]}
                            alt={p.title}
                            className="h-10 w-10 rounded-lg border border-[#E5E7EB] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#111827]">
                              {p.title}
                            </p>
                            <p className="text-xs text-[#6B7280]">
                              {p.brand} • {p.subcategory}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-[#0C831F]">
                            {formatPrice(p.variants[0]?.price ?? 0)}
                          </span>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={handleSubmit}
                        className="w-full bg-[#F4F6F8] px-4 py-2.5 text-left text-xs font-semibold text-[#2874F0] hover:underline"
                      >
                        See all results for &ldquo;{query}&rdquo; →
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-sm text-[#6B7280]">
                      No matching products found. Try another keyword.
                    </div>
                  )
                ) : (
                  <div className="p-4 space-y-3">
                    {customer.recentSearches.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                          Recent Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {customer.recentSearches.map((term) => (
                            <Link
                              key={term}
                              href={`/search?q=${encodeURIComponent(term)}`}
                              className="rounded-full border border-[#E5E7EB] bg-[#F4F6F8] px-3 py-1 text-xs font-medium text-[#111827] hover:border-[#0C831F]"
                            >
                              {term}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        Quick Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {categories.slice(0, 6).map((cat) => (
                          <Link
                            key={cat.id}
                            href={`/categories?cat=${cat.slug}`}
                            className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#0C831F] hover:bg-[#D1FAE5]"
                          >
                            {cat.icon} {cat.shortName}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Seller Hub, Account, Cart */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/seller"
              className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#F4F6F8]"
            >
              <Store className="h-4 w-4 text-[#0C831F]" />
              Sell
            </Link>

            <Link
              href="/account"
              className="hidden sm:flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#111827] transition hover:bg-[#F4F6F8]"
            >
              <User className="h-4 w-4 text-[#6B7280]" />
              <span>{customer.isLoggedIn ? customer.name.split(" ")[0] : "Account"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Cart"
              className="flex items-center gap-2 rounded-xl bg-[#0C831F] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#096A19] active:scale-[0.98]"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartTotals.itemCount > 0 ? (
                <span>
                  {cartTotals.itemCount} • {formatPrice(cartTotals.total)}
                </span>
              ) : (
                <span className="hidden sm:inline">My Cart</span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Sticky Search Bar */}
        <div className="pb-2.5 md:hidden">
          <form onSubmit={handleSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search "${appConfig.appName}" for milk, earbuds, books...`}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-9 pr-4 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0C831F] focus:bg-white focus:outline-none"
            />
          </form>
        </div>
      </div>
    </header>
  );
}
