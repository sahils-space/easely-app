"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { isFlashSaleActiveNow } from "@/lib/flashSales";
import { ProductCard } from "@/components/product/ProductCard";

export function FlashSaleStrip() {
  const { visibleProducts, flashSales } = useStore();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeSales = useMemo(
    () => flashSales.filter((s) => isFlashSaleActiveNow(s, nowMs)),
    [flashSales, nowMs]
  );

  const deals = useMemo(() => {
    const ids = new Set(activeSales.map((s) => s.productId));
    return visibleProducts.filter((p) => ids.has(p.id));
  }, [activeSales, visibleProducts]);

  if (deals.length === 0) return null;

  const earliestEnd = Math.min(
    ...activeSales.map((s) => new Date(s.endTime).getTime())
  );
  const secondsLeft = Math.max(0, Math.floor((earliestEnd - nowMs) / 1000));
  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <section className="rounded-2xl border border-[#FF9900]/30 bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFFBEB] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF9900] text-white">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#111827] sm:text-lg">
              Flash Deals
            </h2>
            <p className="text-xs text-[#6B7280]">
              Limited-time markdowns — auto-reverts when timer ends
            </p>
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
