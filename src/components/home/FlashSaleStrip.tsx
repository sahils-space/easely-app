"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";

export function FlashSaleStrip() {
  const { visibleProducts } = useStore();
  const [secondsLeft, setSecondsLeft] = useState(4 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 4 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const deals = visibleProducts.filter((p) => p.tags.includes("flash-deal"));

  if (deals.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[#FF9900]/30 bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFFBEB] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF9900] text-white">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
              Flash Deals of the Hour
            </h2>
            <p className="text-xs text-[#6B7280]">Limited-time markdowns across categories</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#111827] px-2.5 py-1 font-mono text-xs font-bold text-white">
            Ends in {hrs}:{mins}:{secs}
          </span>
          <Link
            href="/categories?sort=discount"
            className="text-xs font-bold text-[#2874F0] hover:underline"
          >
            See All →
          </Link>
        </div>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {deals.map((product) => (
          <ProductCard key={product.id} product={product} compact />
        ))}
      </div>
    </section>
  );
}
