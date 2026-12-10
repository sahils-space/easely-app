"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";

export function CategoryStrip() {
  const { categories } = useStore();

  return (
    <section aria-label="Shop by Category">
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-8">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories?cat=${cat.slug}`}
            className="tilt-3d flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-[#E5E7EB] bg-white p-2.5 text-center transition hover:-translate-y-1 hover:border-[#0C831F] hover:shadow-md sm:w-auto"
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
        ))}
      </div>
    </section>
  );
}
