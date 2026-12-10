"use client";

import React from "react";
import Link from "next/link";
import { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface ProductRailProps {
  title: string;
  subtitle?: string;
  href: string;
  products: Product[];
}

export function ProductRail({ title, subtitle, href, products }: ProductRailProps) {
  if (products.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-[#6B7280]">{subtitle}</p>}
        </div>
        <Link
          href={href}
          className="shrink-0 text-xs font-bold text-[#0C831F] hover:underline sm:text-sm"
        >
          See All →
        </Link>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} compact />
        ))}
      </div>
    </section>
  );
}
