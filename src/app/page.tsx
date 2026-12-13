"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ShoppingBag, Store } from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";
import { CategoryStrip } from "@/components/home/CategoryStrip";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { FlashSaleStrip } from "@/components/home/FlashSaleStrip";
import { ProductRail } from "@/components/home/ProductRail";

export default function HomePage() {
  const { visibleProducts, sellers, selectedZone, isHydrated, platformSettings } =
    useStore();
  const active = visibleProducts;
  const officialStores = sellers.filter(
    (s) =>
      s.status === "active" &&
      !s.isPaused &&
      (s.isOfficialVerified || s.pinnedToHomepage)
  );

  const trending = active.filter((p) => p.tags.includes("trending"));
  const bestSellers = active.filter((p) => p.tags.includes("best-seller"));
  const under199 = active.filter((p) => (p.variants[0]?.price ?? 999) <= 199);
  const topRated = [...active].sort((a, b) => b.rating - a.rating).slice(0, 10);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6">
        <div className="h-44 animate-pulse rounded-2xl bg-gray-200" />
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 py-4 sm:px-6 sm:py-6">
      <HeroCarousel />
      <CategoryStrip />

      {platformSettings.showOfficialStores && officialStores.length > 0 && (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
                Official Brand Stores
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
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-gradient-to-r from-[#F8FAFC] to-[#EFF6FF] p-3.5 transition-all hover:border-[#2874F0] hover:shadow-md"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-[#2874F0] shadow-sm">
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
                        <span className="truncate text-sm font-extrabold text-[#111827] group-hover:text-[#2874F0]">
                          {store.storeName}
                        </span>
                        <BadgeCheck className="h-4 w-4 shrink-0 text-[#2874F0]" />
                      </div>
                      <p className="truncate text-xs text-[#6B7280]">
                        {storeCount} products • {store.district}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#2874F0] shadow-sm group-hover:bg-[#2874F0] group-hover:text-white">
                    Visit <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {active.length === 0 ? (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#0C831F]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-extrabold text-[#111827]">
            Stores are stocking up — new products launching soon!
          </h2>
          <p className="mx-auto max-w-md text-xs text-[#6B7280]">
            Fresh essentials, electronics, fashion, and local deals are arriving shortly.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#096A19]"
            >
              Browse All Categories
            </Link>
          </div>
        </section>
      ) : (
        <>
          {platformSettings.showFlashDeals && <FlashSaleStrip />}

      <ProductRail
        title={`Trending Near ${selectedZone.town}`}
        subtitle={`Fastest moving picks in ${selectedZone.district}`}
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
        </>
      )}
    </div>
  );
}
