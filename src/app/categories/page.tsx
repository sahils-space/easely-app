"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";

type SortOption = "featured" | "price-asc" | "price-desc" | "rating" | "discount";

function CategoriesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { categories, visibleProducts } = useStore();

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
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const activeCategory = categories.find((c) => c.slug === catParam);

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

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-6 sm:py-5">
      <div className="flex gap-2 sm:gap-4">
        {/* Blinkit/Zepto Left Vertical Category Rail */}
        <aside className="w-20 shrink-0 space-y-1.5 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 sm:w-48 sm:p-2.5 self-start sticky top-20 max-h-[82vh] overflow-y-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleSelectCategory("all")}
            className={`flex w-full flex-col items-center gap-1 rounded-xl p-2 text-center transition sm:flex-row sm:gap-2.5 sm:text-left ${
              catParam === "all"
                ? "bg-[#ECFDF5] text-[#0C831F] ring-1 ring-[#0C831F]/40"
                : "text-[#111827] hover:bg-[#F4F6F8]"
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F4F6F8] text-lg">
              🛍️
            </span>
            <span className="text-[10px] font-bold leading-tight sm:text-xs">
              All Items
            </span>
          </button>

          {categories.map((cat) => {
            const active = catParam === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`flex w-full flex-col items-center gap-1 rounded-xl p-2 text-center transition sm:flex-row sm:gap-2.5 sm:text-left ${
                  active
                    ? "bg-[#ECFDF5] text-[#0C831F] ring-1 ring-[#0C831F]/40"
                    : "text-[#111827] hover:bg-[#F4F6F8]"
                }`}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg"
                  style={{ backgroundColor: cat.color }}
                >
                  {cat.icon}
                </span>
                <span className="text-[10px] font-bold leading-tight sm:text-xs">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right Scrollable Product Grid & Filter Bar */}
        <div className="min-w-0 flex-1 space-y-3">
          {/* Header + Sort + Filter Toggle */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-base font-extrabold text-[#111827] sm:text-xl">
                  {activeCategory ? activeCategory.name : "All Categories"}
                </h1>
                <p className="text-xs text-[#6B7280]">
                  Showing {filteredProducts.length} products
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFiltersMobile((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                </button>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                  className="rounded-xl border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-bold text-[#111827] focus:border-[#0C831F] focus:outline-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="discount">Highest Discount</option>
                </select>
              </div>
            </div>

            {/* Subcategory Pills */}
            {activeCategory && (
              <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                {["All", ...activeCategory.subcategories].map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubcat(sub)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedSubcat === sub
                        ? "bg-[#0C831F] text-white"
                        : "border border-[#E5E7EB] bg-[#F4F6F8] text-[#111827] hover:border-[#0C831F]"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}

            {/* Expandable Filter Controls */}
            {showFiltersMobile && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#E5E7EB] pt-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6B7280]">
                    Brand
                  </label>
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6B7280]">
                    Max Price: ₹{maxPrice}
                  </label>
                  <input
                    type="range"
                    min={100}
                    max={5000}
                    step={50}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#0C831F]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMinRating((r) => (r === 4 ? 0 : 4))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      minRating === 4
                        ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                        : "border-[#E5E7EB] text-[#111827]"
                    }`}
                  >
                    4★ & above
                  </button>
                  <button
                    type="button"
                    onClick={() => setMinDiscount((d) => (d === 20 ? 0 : 20))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      minDiscount === 20
                        ? "border-[#2874F0] bg-[#EFF6FF] text-[#2874F0]"
                        : "border-[#E5E7EB] text-[#111827]"
                    }`}
                  >
                    20%+ OFF
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="accent-[#0C831F]"
                    />
                    In Stock Only
                  </label>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
                  >
                    <X className="h-3 w-3" /> Reset
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
              <p className="text-sm font-bold text-[#111827]">
                No products match your selected filters.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-3 rounded-xl bg-[#0C831F] px-4 py-2 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-3.5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading categories...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}
