"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQ);
  const { visibleProducts, categories, customer, recordSearch } = useStore();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return visibleProducts.slice(0, 12);
    return visibleProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [query, visibleProducts]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => query.trim() && recordSearch(query)}
            placeholder={`Search all products on ${appConfig.appName}...`}
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-10 pr-9 text-sm font-medium text-[#111827] focus:border-[#0C831F] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#6B7280]">Popular:</span>
          {customer.recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="rounded-full border border-[#E5E7EB] bg-[#F4F6F8] px-3 py-1 text-xs font-semibold text-[#111827] hover:border-[#0C831F]"
            >
              {term}
            </button>
          ))}
          {categories.slice(0, 4).map((cat) => (
            <Link
              key={cat.id}
              href={`/categories?cat=${cat.slug}`}
              className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#0C831F]"
            >
              {cat.icon} {cat.shortName}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h1 className="mb-3 text-base font-extrabold text-[#111827]">
          {query.trim()
            ? `${results.length} results for "${query.trim()}"`
            : "Popular Across Store"}
        </h1>
        {results.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
            No products found matching &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading search...</div>}>
      <SearchContent />
    </Suspense>
  );
}
