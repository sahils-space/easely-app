"use client";

import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { FeaturedBoost, Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

export function FeaturedBoostsRail() {
  const { visibleProducts } = useStore();
  const [boosts, setBoosts] = useState<FeaturedBoost[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/boosts", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; boosts?: FeaturedBoost[] }) => {
        if (active && d.ok && Array.isArray(d.boosts)) {
          setBoosts(d.boosts);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const boostedProducts = boosts
    .filter((b) => b.targetType === "product" && b.status === "live")
    .map((b) => visibleProducts.find((p) => p.id === b.targetId))
    .filter((p): p is Product => Boolean(p));

  if (boostedProducts.length === 0) return null;

  return (
    <section className="space-y-3" aria-label="Featured Sponsored Picks">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#FF9900]" />
          <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
            Featured Picks
          </h2>
          <span className="rounded-full bg-[#FFF3E0] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
            Sponsored
          </span>
        </div>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {boostedProducts.map((p) => (
          <ProductCard key={p.id} product={p} compact />
        ))}
      </div>
    </section>
  );
}
