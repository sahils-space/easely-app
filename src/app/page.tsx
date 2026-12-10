"use client";

import React from "react";
import Link from "next/link";
import { PackagePlus, Store } from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { CategoryStrip } from "@/components/home/CategoryStrip";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { FlashSaleStrip } from "@/components/home/FlashSaleStrip";
import { ProductRail } from "@/components/home/ProductRail";

export default function HomePage() {
  const { visibleProducts, selectedZone, isHydrated } = useStore();
  const active = visibleProducts;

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

      {active.length === 0 ? (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#0C831F]">
            <PackagePlus className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-extrabold text-[#111827]">
            Your Store Catalog Is Ready
          </h2>
          <p className="mx-auto max-w-md text-xs text-[#6B7280]">
            All sample products have been cleared. Upload your own products via CSV/JSON in the Seller Hub or add items from Super Admin.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              href="/seller"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#096A19]"
            >
              <Store className="h-4 w-4" /> Upload Catalog in Seller Hub
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
            >
              Open Super Admin →
            </Link>
          </div>
        </section>
      ) : (
        <>
          <FlashSaleStrip />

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
