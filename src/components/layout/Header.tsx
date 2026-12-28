"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  Clock,
  Gift,
  Mic,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from "lucide-react";
import { formatPrice, appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";

function fuzzyScore(text: string, q: string): number {
  const hay = text.toLowerCase();
  if (hay.includes(q)) return 3;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => hay.includes(t))) return 2;
  // Subsequence / 1-typo tolerance for queries >= 4 chars
  if (q.length >= 4) {
    let qi = 0;
    for (let hi = 0; hi < hay.length && qi < q.length; hi++) {
      if (hay[hi] === q[qi]) qi++;
    }
    if (qi === q.length) return 1;
  }
  return 0;
}

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    cartTotals,
    setCartOpen,
    visibleProducts,
    sellers,
    customer,
    recordSearch,
    platformSettings,
  } = useStore();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    const supported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    queueMicrotask(() => setVoiceSupported(supported));
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const suggestions = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleProducts
      .map((p) => ({
        p,
        score: Math.max(
          fuzzyScore(p.title, q),
          fuzzyScore(p.brand, q),
          fuzzyScore(p.subcategory, q)
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.p)
      .slice(0, 6);
  }, [debouncedQuery, visibleProducts]);

  const matchingShops = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return sellers
      .filter(
        (s) =>
          s.status === "active" &&
          !s.isPaused &&
          fuzzyScore(s.storeName, q) > 0
      )
      .slice(0, 2);
  }, [debouncedQuery, sellers]);

  const startVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.interimResults = false;
      setIsListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuery(transcript);
          setDebouncedQuery(transcript);
          setIsFocused(true);
          recordSearch(transcript);
        }
      };
      rec.onend = () => setIsListening(false);
      rec.onerror = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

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

  return (
    <header
      className={`no-print sticky top-0 z-40 transition-shadow duration-200 ${
        isScrolled ? "shadow-md backdrop-blur-md" : "shadow-sm"
      }`}
    >
      {platformSettings.announcementEnabled && platformSettings.announcementText && (
        <div
          className="px-3 py-1.5 text-center text-[11px] font-extrabold text-white"
          style={{ backgroundColor: platformSettings.primaryColor || "#00B14F" }}
        >
          {platformSettings.announcementText}
        </div>
      )}

      <div
        className="text-white transition-colors duration-200"
        style={{
          background: isScrolled
            ? "linear-gradient(180deg, rgba(0,121,107,0.95) 0%, rgba(0,105,92,0.95) 100%)"
            : "linear-gradient(180deg, #00796B 0%, #00695C 100%)",
        }}
      >
        <div className="mx-auto max-w-7xl px-3 pb-3 pt-2.5 sm:px-6">
          {/* Top Row: Easely Brand (Left) & Frosted Circular Icons (Right) */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex min-w-0 items-center gap-2 focus:outline-none"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/95 p-0.5 shadow-xs">
                <img
                  src={appConfig.logoUrl}
                  alt={platformSettings.appName}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="truncate text-lg font-black tracking-tight text-white sm:text-xl">
                {platformSettings.appName}
              </span>
            </Link>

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
                className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                {customer.avatarUrl ? (
                  <img
                    src={customer.avatarUrl}
                    alt={customer.name || "Account"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4" />
                )}
                {customer.isLoggedIn && !customer.avatarUrl && (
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
                placeholder="Search books, electronics & more..."
                className="h-11 w-full rounded-xl bg-white pl-10 pr-20 text-sm font-medium text-[#111827] placeholder-[#6B7280] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#00B14F]"
              />
              <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setDebouncedQuery("");
                    }}
                    aria-label="Clear search"
                    className="rounded-lg p-1 text-[#6B7280] hover:text-[#111827]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                {voiceSupported && (
                  <button
                    type="button"
                    onClick={startVoiceSearch}
                    aria-label="Voice Search"
                    className={`rounded-lg p-1.5 transition ${
                      isListening
                        ? "animate-pulse bg-red-50 text-red-600"
                        : "text-[#00796B] hover:bg-[#E6F9EE]"
                    }`}
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>

            {isFocused && !debouncedQuery.trim() && customer.recentSearches.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white p-3 text-[#111827] shadow-xl">
                <p className="mb-2 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#6B7280]">
                  <Clock className="h-3 w-3" /> Recent Searches
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {customer.recentSearches.slice(0, 5).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setQuery(term);
                        setDebouncedQuery(term);
                        router.push(`/search?q=${encodeURIComponent(term)}`);
                        setIsFocused(false);
                      }}
                      className="rounded-full border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-1 text-xs font-bold text-[#111827] hover:border-[#00B14F]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isFocused && (suggestions.length > 0 || matchingShops.length > 0) && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white text-[#111827] shadow-xl">
                {matchingShops.map((shop) => (
                  <Link
                    key={shop.id}
                    href={`/shop/${getSellerSlug(shop, sellers)}`}
                    onClick={() => setIsFocused(false)}
                    className="flex items-center justify-between gap-3 border-b border-[#F3F4F6] bg-[#F3FAEE] px-4 py-2.5 hover:bg-[#E6F9EE]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00796B] text-white">
                        <Store className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 truncate text-sm font-extrabold text-[#111827]">
                          {shop.storeName}
                          {shop.isOfficialVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#00B14F]" />
                          )}
                        </p>
                        <p className="text-[11px] font-semibold text-[#00796B]">
                          Official Brand Store
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#00796B]">
                      Visit →
                    </span>
                  </Link>
                ))}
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
                      <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
                        <span>{p.brand}</span>
                        {p.deliveryType === "free" && (
                          <span className="rounded-full bg-[#E6F9EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#00796B]">
                            Free Delivery
                          </span>
                        )}
                      </div>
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
