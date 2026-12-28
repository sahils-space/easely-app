"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { Product } from "@/types/store";
import { getSellerSlug } from "@/lib/shopWindows";
import { CategoryStrip } from "@/components/home/CategoryStrip";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { FlashSaleStrip } from "@/components/home/FlashSaleStrip";
import { FeaturedBoostsRail } from "@/components/home/FeaturedBoostsRail";
import { ProductRail } from "@/components/home/ProductRail";
import { ShopByVideoRail } from "@/components/video/ShopByVideoRail";

export default function HomePage() {
  const {
    visibleProducts,
    sellers,
    isHydrated,
    platformSettings,
    userOrders,
    customer,
  } = useStore();
  const active = visibleProducts;

  const officialStores = sellers.filter(
    (s) =>
      s.status === "active" &&
      !s.isPaused &&
      (s.isOfficialVerified || s.pinnedToHomepage)
  );

  const activeOrder = userOrders.find(
    (o) => !["Delivered", "Cancelled", "Returned"].includes(o.status)
  );

  const trending =
    active.filter((p) => p.tags.includes("trending")).length > 0
      ? active.filter((p) => p.tags.includes("trending"))
      : active.slice(0, 10);
  const bestSellers =
    active.filter((p) => p.tags.includes("best-seller")).length > 0
      ? active.filter((p) => p.tags.includes("best-seller"))
      : active.slice(10, 20);
  const under199 = active.filter((p) => (p.variants[0]?.price ?? 999) <= 199);
  const topRated = [...active].sort((a, b) => b.rating - a.rating).slice(0, 10);
  const recentlyViewedProducts = customer.recentlyViewed
    .map((id) => active.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 10);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-5 px-3 py-5 sm:px-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl shimmer-skeleton" />
          <div className="h-24 rounded-2xl shimmer-skeleton" />
        </div>
        <div className="h-44 rounded-2xl shimmer-skeleton" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 rounded-2xl border border-[#F3F4F6] bg-white p-2.5">
              <div className="aspect-square w-full rounded-xl shimmer-skeleton" />
              <div className="h-3 w-3/4 rounded-md shimmer-skeleton" />
              <div className="h-3 w-1/2 rounded-md shimmer-skeleton" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pb-24 pt-4 sm:px-6 sm:pt-5">
      {/* 2-Card SpeedyKart Vertical Switcher */}
      <section className="grid grid-cols-2 gap-3">
        <Link
          href="/categories"
          className="group flex items-center justify-between gap-2 rounded-2xl border border-[#1E88E5]/20 bg-[#EAF2FF] p-3.5 shadow-xs transition hover:border-[#1E88E5]"
        >
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#1E88E5] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
              Fast Dispatch
            </span>
            <h2 className="mt-1 truncate text-sm font-black text-[#111827] sm:text-base">
              {platformSettings.appName} Mart
            </h2>
            <p className="truncate text-[11px] font-medium text-[#4B5563]">
              Books, Electronics &amp; Daily
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#1E88E5] shadow-xs group-hover:scale-105 transition">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </Link>

        <Link
          href={
            officialStores[0]
              ? `/shop/${getSellerSlug(officialStores[0], sellers)}`
              : "/categories?cat=books"
          }
          className="group flex items-center justify-between gap-2 rounded-2xl border border-[#00B14F]/25 bg-[#F3FAEE] p-3.5 shadow-xs transition hover:border-[#00B14F]"
        >
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#00B14F] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
              Verified
            </span>
            <h2 className="mt-1 truncate text-sm font-black text-[#111827] sm:text-base">
              Brand Shops
            </h2>
            <p className="truncate text-[11px] font-medium text-[#4B5563]">
              {officialStores[0]?.storeName || "Official Stores"}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#00B14F] shadow-xs group-hover:scale-105 transition">
            <Store className="h-5 w-5" />
          </div>
        </Link>
      </section>

      <HeroCarousel />

      {/* Live Order Floating Pill */}
      {activeOrder && (
        <Link
          href={`/orders/${activeOrder.id}`}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#1E88E5]/25 bg-white px-4 py-3 shadow-md transition hover:border-[#1E88E5]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF2FF] text-[#1E88E5]">
              <Bike className="h-4 w-4" />
            </span>
            <p className="truncate text-xs font-extrabold text-[#111827] sm:text-sm">
              {activeOrder.status} · Track live ·{" "}
              <span className="text-[#1E88E5]">#{activeOrder.id}</span>
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#1E88E5]" />
        </Link>
      )}

      <CategoryStrip />

      {platformSettings.showOfficialStores && officialStores.length > 0 && (
        <section
          id="official-stores"
          className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-extrabold text-[#111827] sm:text-lg">
                <Sparkles className="h-4 w-4 text-[#00B14F]" /> Official Brand
                Stores
              </h2>
              <p className="text-xs text-[#6B7280]">
                Verified storefronts with curated sections &amp; direct dispatch
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {officialStores.map((store) => {
              const storeCount = active.filter((p) => p.sellerId === store.id).length;
              return (
                <Link
                  key={store.id}
                  href={`/shop/${getSellerSlug(store, sellers)}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#F3F4F6] bg-[#EAF2FF]/60 p-3.5 transition-all hover:border-[#1E88E5] hover:shadow-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-[#1E88E5] shadow-xs">
                      {store.logoUrl ? (
                        <img
                          src={store.logoUrl}
                          alt={store.storeName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Store className="h-6 w-6" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-extrabold text-[#111827] group-hover:text-[#1E88E5]">
                          {store.storeName}
                        </span>
                        <BadgeCheck className="h-4 w-4 shrink-0 text-[#1E88E5]" />
                      </div>
                      <p className="truncate text-xs text-[#6B7280]">
                        {storeCount} products • {store.district}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E88E5] shadow-xs group-hover:bg-[#1E88E5] group-hover:text-white">
                    Visit <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {active.length === 0 ? (
        <section className="space-y-3 rounded-2xl border border-[#F3F4F6] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F9EE] text-[#00B14F]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-extrabold text-[#111827]">
            Stores are stocking up — new products launching soon!
          </h2>
          <p className="mx-auto max-w-md text-xs text-[#6B7280]">
            Fresh essentials, electronics, fashion, and local deals are arriving
            shortly.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B14F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#009944]"
            >
              Browse All Categories
            </Link>
          </div>
        </section>
      ) : (
        <>
          <FeaturedBoostsRail />

          {platformSettings.showFlashDeals && <FlashSaleStrip />}

          <ShopByVideoRail />

          <ProductRail
            title="Trending Now"
            subtitle={`Fastest moving picks across ${platformSettings.appName}`}
            href="/categories?sort=featured"
            products={trending}
          />

          <ProductRail
            title="Best Sellers"
            subtitle={`Customer favorites across ${appConfig.appName}`}
            href="/categories?sort=rating"
            products={bestSellers}
          />

          <ProductRail
            title={`Under ${appConfig.currencySymbol}199`}
            subtitle="Everyday steals & quick basket fillers"
            href="/categories?maxPrice=199"
            products={under199}
          />

          <ProductRail
            title="Top Rated (4.5★ & Above)"
            subtitle="Highest rated products with verified reviews"
            href="/categories?minRating=4"
            products={topRated}
          />

          {recentlyViewedProducts.length > 0 && (
            <ProductRail
              title="Recently Viewed"
              subtitle="Pick up where you left off"
              href="/categories"
              products={recentlyViewedProducts}
            />
          )}
        </>
      )}
    </div>
  );
}
