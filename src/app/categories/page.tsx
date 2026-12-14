"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Bike,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";

type SortOption = "featured" | "price-asc" | "price-desc" | "rating" | "discount";

function CategoriesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { categories, visibleProducts, userOrders, platformSettings } = useStore();

  const catParam = searchParams.get("cat") ?? "all";
  const initialMaxPrice = Number(searchParams.get("maxPrice") ?? 0);
  const initialMinRating = Number(searchParams.get("minRating") ?? 0);
  const initialSort = (searchParams.get("sort") as SortOption) ?? "featured";

  const [selectedSubcat, setSelectedSubcat] = useState<string>("All");
  const [selectedBrand, setSelectedBrand] = useState<string>("All");
  const [maxPrice, setMaxPrice] = useState<number>(initialMaxPrice || 5000);
  const [minRating, setMinRating] = useState<number>(initialMinRating || 0);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [showFilters, setShowFilters] = useState(false);

  const activeCategory = categories.find((c) => c.slug === catParam);
  const activeOrder = userOrders.find(
    (o) => !["Delivered", "Cancelled", "Returned"].includes(o.status)
  );

  const handleSelectCategory = (slug: string) => {
    setSelectedSubcat("All");
    setSelectedBrand("All");
    if (slug === "all") {
      router.push("/categories");
    } else {
      router.push(`/categories?cat=${slug}`);
    }
  };

  const categoryProducts = useMemo(() => {
    return visibleProducts.filter(
      (p) => catParam === "all" || p.categorySlug === catParam
    );
  }, [visibleProducts, catParam]);

  const subcategories = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(categoryProducts.map((p) => p.subcategory).filter(Boolean))
      ),
    ];
  }, [categoryProducts]);

  const brands = useMemo(() => {
    return ["All", ...Array.from(new Set(categoryProducts.map((p) => p.brand)))];
  }, [categoryProducts]);

  const filteredProducts = useMemo(() => {
    const list = categoryProducts.filter((p) => {
      const v = p.variants[0];
      if (!v) return false;
      if (selectedSubcat !== "All" && p.subcategory !== selectedSubcat) return false;
      if (selectedBrand !== "All" && p.brand !== selectedBrand) return false;
      if (v.price > maxPrice) return false;
      if (p.rating < minRating) return false;
      const disc = v.mrp > v.price ? ((v.mrp - v.price) / v.mrp) * 100 : 0;
      if (disc < minDiscount) return false;
      if (inStockOnly && p.variants.every((vr) => vr.stock <= 0)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const pa = a.variants[0]?.price ?? 0;
      const pb = b.variants[0]?.price ?? 0;
      if (sortBy === "price-asc") return pa - pb;
      if (sortBy === "price-desc") return pb - pa;
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "discount") {
        const da = ((a.variants[0]?.mrp ?? 1) - pa) / (a.variants[0]?.mrp ?? 1);
        const db = ((b.variants[0]?.mrp ?? 1) - pb) / (b.variants[0]?.mrp ?? 1);
        return db - da;
      }
      return 0;
    });
  }, [
    categoryProducts,
    selectedSubcat,
    selectedBrand,
    maxPrice,
    minRating,
    minDiscount,
    inStockOnly,
    sortBy,
  ]);

  const clearAllFilters = () => {
    setSelectedSubcat("All");
    setSelectedBrand("All");
    setMaxPrice(5000);
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
    setSortBy("featured");
  };

  const heroImage = filteredProducts[0]?.images[0] || categoryProducts[0]?.images[0];
  const heroTitle = activeCategory ? activeCategory.name : "All Categories";

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-28">
      {/* Full-Bleed Category Hero Header */}
      <div className="relative">
        <div
          className="relative h-44 overflow-hidden sm:h-52"
          style={{
            background: "linear-gradient(135deg, #00796B 0%, #004D40 100%)",
          }}
        >
          {heroImage && (
            <img
              src={heroImage}
              alt={heroTitle}
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20" />

          <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-between px-4 py-4 sm:px-6">
            {/* Top Bar: Circular Dark Translucent Back (<) & Search */}
            <div className="flex items-center justify-between">
              <Link
                href="/"
                aria-label="Back to Home"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
              >
                <ChevronLeft className="h-5 w-5" />
              </Link>

              <Link
                href="/search"
                aria-label="Search Products"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
              >
                <Search className="h-4 w-4" />
              </Link>
            </div>

            {/* Bold White Title + Items Subtitle */}
            <div className={activeOrder ? "pb-4" : ""}>
              <div className="flex items-center gap-2">
                {activeCategory && (
                  <span className="text-2xl">{activeCategory.icon}</span>
                )}
                <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                  {heroTitle}
                </h1>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-white/85 sm:text-sm">
                {filteredProducts.length} items available
              </p>
            </div>
          </div>
        </div>

        {/* Floating Live-Order Pill Overlapping Bottom Edge of Hero */}
        {activeOrder && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6">
            <Link
              href={`/orders/${activeOrder.id}`}
              className="-mt-5 relative z-10 flex items-center justify-between gap-3 rounded-2xl border border-[#1E88E5]/20 bg-white px-4 py-2.5 shadow-lg transition hover:border-[#1E88E5]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF2FF] text-[#1E88E5]">
                  <Bike className="h-3.5 w-3.5" />
                </span>
                <p className="truncate text-xs font-extrabold text-[#111827]">
                  {activeOrder.status} · Track live ·{" "}
                  <span className="text-[#1E88E5]">#{activeOrder.id}</span>
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#1E88E5]" />
            </Link>
          </div>
        )}
      </div>

      {/* Category Switcher & Filters */}
      <div className="mx-auto max-w-7xl space-y-4 px-3 pt-4 sm:px-6">
        {/* Horizontal Category Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleSelectCategory("all")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              catParam === "all"
                ? "bg-[#00796B] text-white shadow-xs"
                : "border border-[#E5E7EB] bg-white text-[#374151]"
            }`}
          >
            All Items
          </button>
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
            return ordered.map((c) => {
              if (c.slug === "groceries" && gSoon) {
                return (
                  <span
                    key={c.id}
                    aria-disabled="true"
                    className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-full border border-[#F3F4F6] bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#9CA3AF]"
                  >
                    <span>{c.icon}</span>
                    <span>{c.shortName}</span>
                    <span className="rounded-full bg-[#FFF3E0] px-1.5 py-0.5 text-[9px] font-extrabold text-[#B45309]">
                      Coming Soon
                    </span>
                  </span>
                );
              }
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCategory(c.slug)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    catParam === c.slug
                      ? "bg-[#00796B] text-white shadow-xs"
                      : "border border-[#E5E7EB] bg-white text-[#374151]"
                  }`}
                >
                  <span>{c.icon}</span>
                  <span>{c.shortName}</span>
                </button>
              );
            });
          })()}
        </div>

        {/* Subcategory Pills */}
        {subcategories.length > 2 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcat(sub)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  selectedSubcat === sub
                    ? "border-[#00B14F] bg-[#E6F9EE] text-[#00796B]"
                    : "border-[#E5E7EB] bg-white text-[#6B7280]"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* Toolbar: Filter Button + Sort */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F3F4F6] bg-white px-3.5 py-2.5 shadow-xs">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7F8FA] px-3 py-1.5 text-xs font-extrabold text-[#111827]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00796B]" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#6B7280]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-xs font-bold text-[#111827] focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="discount">Highest Discount</option>
            </select>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-[#111827]">Refine Results</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-bold text-[#1E88E5]"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="text-[#6B7280]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Max Price: ₹{maxPrice}
                </label>
                <input
                  type="range"
                  min={50}
                  max={5000}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#00B14F]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Brand
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] px-2.5 font-semibold"
                >
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#111827]">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="h-4 w-4 accent-[#00B14F]"
                  />
                  In Stock Only
                </label>
              </div>
            </div>
          </div>
        )}

        {/* 2-Column Quick-Commerce Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-10 text-center space-y-3">
            <p className="text-sm font-extrabold text-[#111827]">
              No products found here right now — browse other categories.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="rounded-xl bg-[#00B14F] px-4 py-2 text-xs font-extrabold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-6 text-xs text-[#6B7280]">
          Loading categories...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
