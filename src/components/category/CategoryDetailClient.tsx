"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";

export function CategoryDetailClient({ slug }: { slug: string }) {
  const { categories, visibleProducts, isHydrated } = useStore();
  const category = categories.find((c) => c.slug === slug);
  const [selectedSub, setSelectedSub] = useState("all");

  const items = useMemo(() => {
    return visibleProducts.filter((p) => {
      if (p.categorySlug !== slug) return false;
      if (selectedSub !== "all" && p.subcategory !== selectedSub) return false;
      return true;
    });
  }, [visibleProducts, slug, selectedSub]);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:px-6">
        <div className="h-32 rounded-2xl shimmer-skeleton" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 rounded-2xl border border-[#F3F4F6] bg-white p-2.5">
              <div className="aspect-square w-full rounded-xl shimmer-skeleton" />
              <div className="h-3 w-3/4 rounded-md shimmer-skeleton" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-24">
      {/* Category Header */}
      <div
        className="px-4 py-6 text-white sm:px-6"
        style={{
          background: "linear-gradient(135deg, #00796B 0%, #004D40 100%)",
        }}
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/categories"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
              aria-label="Back to Categories"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/search"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
              aria-label="Search Products"
            >
              <Search className="h-4 w-4" />
            </Link>
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">
            {category?.name ?? "Category"}
          </h1>
          <p className="mt-1 text-xs font-semibold text-white/85">
            {items.length} item{items.length === 1 ? "" : "s"} available • Fast Dispatch
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-4 px-3 pt-4 sm:px-6">
        {/* Visible Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]"
        >
          <Link href="/" className="font-semibold hover:text-[#00796B]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/categories" className="font-semibold hover:text-[#00796B]">
            Categories
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-bold text-[#111827]">
            {category?.name ?? slug}
          </span>
        </nav>

        {/* Subcategory Pills */}
        {category && category.subcategories.length > 0 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSub("all")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                selectedSub === "all"
                  ? "bg-[#00796B] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#4B5563]"
              }`}
            >
              All
            </button>
            {category.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSub(sub)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  selectedSub === sub
                    ? "bg-[#00796B] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#4B5563]"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid */}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-8 text-center">
            <p className="text-sm font-extrabold text-[#111827]">
              No products found here right now
            </p>
            <Link
              href="/categories"
              className="mt-4 inline-flex rounded-xl bg-[#00796B] px-5 py-2 text-xs font-extrabold text-white"
            >
              Browse All Categories
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
