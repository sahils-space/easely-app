"use client";

import React, { useEffect, useState } from "react";
import { Flame, Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { isFlashSaleActiveNow } from "@/lib/flashSales";
import { FlashSaleItem } from "@/types/store";

export function FlashSalesTab() {
  const { products, refreshFlashSales } = useStore();
  const [sales, setSales] = useState<FlashSaleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [productId, setProductId] = useState("");
  const [flashPrice, setFlashPrice] = useState("");
  const [durationHours, setDurationHours] = useState("6");
  const [maxQty, setMaxQty] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeProducts = products.filter((p) => p.isActive);

  useEffect(() => {
    let active = true;
    fetch("/api/flash-sales?all=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; flashSales?: FlashSaleItem[] }) => {
        if (active && d.ok && Array.isArray(d.flashSales)) {
          setSales(d.flashSales);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !flashPrice) return;
    setSubmitting(true);
    try {
      const now = new Date();
      const hrs = Math.max(0.1, Number(durationHours) || 6);
      const end = new Date(now.getTime() + hrs * 3600 * 1000);
      const res = await fetch("/api/flash-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          flashPrice: Number(flashPrice),
          startTime: now.toISOString(),
          endTime: end.toISOString(),
          maxQuantity: maxQty.trim() ? Number(maxQty) : null,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; flashSale?: FlashSaleItem };
      if (res.ok && data.ok && data.flashSale) {
        setSales((prev) => [data.flashSale!, ...prev]);
        setFlashPrice("");
        setMaxQty("");
        refreshFlashSales();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/flash-sales?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSales((prev) => prev.filter((s) => s.id !== id));
      refreshFlashSales();
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4 text-xs"
      >
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
            <Flame className="h-4 w-4 text-[#FF9900]" />
            Create Flash Sale (Live Countdown)
          </h2>
          <p className="text-[#6B7280]">
            Flash price applies automatically on storefront &amp; checkout and reverts when the timer expires.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-[#374151]">
              Select Product *
            </label>
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            >
              <option value="">Choose a product...</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} (Regular: {formatPrice(p.variants[0]?.price ?? 0)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Flash Price (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={flashPrice}
              onChange={(e) => setFlashPrice(e.target.value)}
              placeholder="e.g. 99"
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Duration (Hours) *
            </label>
            <input
              type="number"
              required
              step="0.5"
              min={0.1}
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Max Qty Cap (Optional)
            </label>
            <input
              type="number"
              min={1}
              value={maxQty}
              onChange={(e) => setMaxQty(e.target.value)}
              placeholder="Unlimited"
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF9900] px-4 font-extrabold text-white hover:bg-amber-600 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {submitting ? "Starting..." : "Start Flash Sale"}
        </button>
      </form>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3 text-xs">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Configured Flash Sales ({sales.length})
        </h3>
        {loading ? (
          <p className="text-[#6B7280]">Loading flash sales...</p>
        ) : sales.length === 0 ? (
          <p className="text-[#6B7280]">No flash sales created yet.</p>
        ) : (
          <div className="space-y-2">
            {sales.map((s) => {
              const prod = products.find((p) => p.id === s.productId);
              const live = isFlashSaleActiveNow(s);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3"
                >
                  <div>
                    <p className="font-extrabold text-[#111827]">
                      {prod?.title || s.productId}
                    </p>
                    <p className="text-[#6B7280]">
                      Flash Price:{" "}
                      <strong className="text-[#0C831F]">
                        {formatPrice(s.flashPrice)}
                      </strong>{" "}
                      • Ends: {new Date(s.endTime).toLocaleString()}
                      {s.maxQuantity ? ` • Cap: ${s.maxQuantity}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        live
                          ? "bg-[#ECFDF5] text-[#0C831F]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {live ? "LIVE" : "EXPIRED"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDelete(s.id)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete flash sale"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
