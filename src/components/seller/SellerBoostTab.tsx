"use client";

import React, { useEffect, useState } from "react";
import { Megaphone, Sparkles } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { FeaturedBoost, Product, Seller } from "@/types/store";

const DEFAULT_PLANS = [
  { days: 3, fee: 49 },
  { days: 7, fee: 99 },
];

export function SellerBoostTab({
  seller,
  myProducts,
}: {
  seller: Seller;
  myProducts: Product[];
}) {
  const { platformSettings } = useStore();
  const plans =
    platformSettings.boostPlans && platformSettings.boostPlans.length > 0
      ? platformSettings.boostPlans
      : DEFAULT_PLANS;

  const [boosts, setBoosts] = useState<FeaturedBoost[]>([]);
  const [targetId, setTargetId] = useState("");
  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeProducts = myProducts.filter((p) => p.isActive);

  useEffect(() => {
    let active = true;
    fetch(`/api/boosts?sellerId=${encodeURIComponent(seller.id)}`, {
      cache: "no-store",
    })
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
  }, [seller.id]);

  const handleRequestBoost = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = activeProducts.find((p) => p.id === targetId);
    const plan = plans[selectedPlanIdx] ?? plans[0];
    if (!prod || !plan) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/boosts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerId: seller.id,
          sellerName: seller.storeName,
          targetType: "product",
          targetId: prod.id,
          targetTitle: prod.title,
          durationDays: plan.days,
          feeAmount: plan.fee,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        boost?: FeaturedBoost;
        error?: string;
      };
      if (res.ok && data.ok && data.boost) {
        setBoosts((prev) => [data.boost!, ...prev]);
        setTargetId("");
        setFeedback("Boost request submitted! It will go live once approved by Admin.");
      } else {
        setFeedback(data.error || "Could not submit boost request.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <form
        onSubmit={handleRequestBoost}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
            <Megaphone className="h-4 w-4 text-[#00B14F]" />
            Promote / Boost Products to Homepage Top
          </h2>
          <p className="text-[#6B7280]">
            Feature your best product in the Sponsored Picks strip at the top of Easely.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Select Live Product *
            </label>
            <select
              required
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            >
              <option value="">Choose a product...</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatPrice(p.variants[0]?.price ?? 0)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Boost Duration &amp; Fee
            </label>
            <div className="grid grid-cols-2 gap-2">
              {plans.map((plan, idx) => (
                <button
                  key={plan.days}
                  type="button"
                  onClick={() => setSelectedPlanIdx(idx)}
                  className={`rounded-xl border px-3 py-2 text-left font-extrabold transition ${
                    selectedPlanIdx === idx
                      ? "border-[#00B14F] bg-[#E6F9EE] text-[#00796B]"
                      : "border-[#E5E7EB] text-[#4B5563]"
                  }`}
                >
                  {formatPrice(plan.fee)} • {plan.days} Days
                </button>
              ))}
            </div>
          </div>
        </div>

        {feedback && (
          <p className="rounded-xl bg-[#E6F9EE] px-3 py-2 font-bold text-[#00796B]">
            {feedback}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || activeProducts.length === 0}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#00796B] px-5 font-extrabold text-white hover:bg-[#00695C] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {submitting ? "Submitting..." : "Request Featured Boost"}
        </button>
      </form>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Your Boost Requests ({boosts.length})
        </h3>
        {boosts.length === 0 ? (
          <p className="text-[#6B7280]">No boost requests yet.</p>
        ) : (
          <div className="space-y-2">
            {boosts.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-3"
              >
                <div>
                  <p className="font-extrabold text-[#111827]">{b.targetTitle}</p>
                  <p className="text-[#6B7280]">
                    {b.durationDays} Days • {formatPrice(b.feeAmount)}
                    {b.expiresAt
                      ? ` • Expires ${new Date(b.expiresAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    b.status === "live"
                      ? "bg-[#ECFDF5] text-[#0C831F]"
                      : b.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
