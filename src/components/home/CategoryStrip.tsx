"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";

export function CategoryStrip() {
  const { categories, visibleProducts, platformSettings } = useStore();

  const groceriesCount = visibleProducts.filter(
    (p) => p.categorySlug === "groceries"
  ).length;
  const groceriesComingSoon =
    !platformSettings.groceriesEnabled && groceriesCount === 0;

  // Put active categories first, and Groceries at the end when Coming Soon
  const ordered = groceriesComingSoon
    ? [
        ...categories.filter((c) => c.slug !== "groceries"),
        ...categories.filter((c) => c.slug === "groceries"),
      ]
    : categories;

  return (
    <section aria-label="Shop by Category">
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-8">
        {ordered.map((cat) => {
          const isComingSoon = cat.slug === "groceries" && groceriesComingSoon;
          if (isComingSoon) {
            return (
              <div
                key={cat.id}
                aria-disabled="true"
                className="relative flex w-20 shrink-0 cursor-not-allowed flex-col items-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white/80 p-2.5 text-center opacity-75 sm:w-auto"
              >
                <span className="absolute right-1.5 top-1.5 rounded-full bg-[#FFF3E0] px-1.5 py-0.5 text-[8px] font-extrabold text-[#B45309]">
                  Soon
                </span>
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl grayscale-[30%]"
                  style={{ backgroundColor: cat.color }}
                >
                  {cat.icon}
                </div>
                <span className="line-clamp-2 text-[11px] font-bold leading-tight text-[#6B7280]">
                  {cat.name}
                </span>
                <span className="rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[9px] font-extrabold text-[#6B7280]">
                  Coming Soon
                </span>
              </div>
            );
          }

          return (
            <Link
              key={cat.id}
              href={`/categories?cat=${cat.slug}`}
              className="tilt-3d flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white p-2.5 text-center transition hover:-translate-y-1 hover:border-[#00B14F] hover:shadow-md sm:w-auto"
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl transition-transform duration-200 group-hover:scale-110"
                style={{ backgroundColor: cat.color }}
              >
                {cat.icon}
              </div>
              <span className="line-clamp-2 text-[11px] font-bold leading-tight text-[#111827]">
                {cat.name}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
