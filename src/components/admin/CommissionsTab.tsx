"use client";

import React, { useState } from "react";
import { Percent, Save } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { CategorySlug } from "@/types/store";

export function CommissionsTab() {
  const {
    commissionConfig,
    categories,
    sellers,
    updateCommissionConfig,
    updateSellerCommission,
  } = useStore();

  const [globalDefault, setGlobalDefault] = useState(
    String(commissionConfig.globalDefaultPct)
  );
  const [categoryRates, setCategoryRates] = useState<Record<CategorySlug, number>>(
    commissionConfig.categoryRates
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    updateCommissionConfig({
      globalDefaultPct: Math.max(0, Math.min(50, Number(globalDefault) || 10)),
      categoryRates,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Global + Category Commission Rules */}
      <form
        onSubmit={handleSaveRules}
        className="lg:col-span-7 space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#111827]">
              Automated Profit Margin & Commission Rules
            </h3>
            <p className="text-[#6B7280]">
              Applied automatically on every order split and seller margin calculator
            </p>
          </div>
          <Percent className="h-5 w-5 text-[#2874F0]" />
        </div>

        <div>
          <label className="mb-1 block font-bold text-[#111827]">
            Global Default Commission (%)
          </label>
          <input
            type="number"
            min={0}
            max={50}
            step={0.5}
            value={globalDefault}
            onChange={(e) => setGlobalDefault(e.target.value)}
            className="h-10 w-40 rounded-xl border border-[#E5E7EB] px-3 font-extrabold text-[#111827]"
          />
        </div>

        <div>
          <p className="mb-2 font-bold text-[#111827]">
            Category-Level Commission Overrides (%)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] px-3 py-2"
              >
                <span className="font-semibold text-[#111827]">
                  {cat.icon} {cat.name}
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={categoryRates[cat.slug] ?? 10}
                    onChange={(e) =>
                      setCategoryRates((prev) => ({
                        ...prev,
                        [cat.slug]: Number(e.target.value) || 0,
                      }))
                    }
                    className="h-8 w-16 rounded-lg border border-[#E5E7EB] bg-white px-2 text-right font-bold"
                  />
                  <span className="font-bold text-[#6B7280]">%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C831F] px-5 py-2.5 font-extrabold text-white hover:bg-[#096A19]"
          >
            <Save className="h-4 w-4" /> Save Commission Rules
          </button>
          {savedNotice && (
            <span className="font-bold text-[#0C831F]">
              Rules saved & active!
            </span>
          )}
        </div>
      </form>

      {/* Per-Seller Custom Overrides */}
      <div className="lg:col-span-5 space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
        <div>
          <h3 className="text-sm font-extrabold text-[#111827]">
            Per-Seller Custom Commission (%)
          </h3>
          <p className="text-[#6B7280]">
            Reward Official Verified top sellers with lower rates (leave blank for category default)
          </p>
        </div>

        <div className="space-y-2.5">
          {sellers.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3"
            >
              <div>
                <p className="font-bold text-[#111827]">{s.storeName}</p>
                <p className="text-[11px] text-[#6B7280]">
                  {s.isOfficialVerified ? "Official Verified ✓" : "Standard Seller"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={50}
                  placeholder="Auto"
                  value={s.customCommissionPct ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateSellerCommission(
                      s.id,
                      val === "" ? undefined : Math.max(0, Math.min(50, Number(val)))
                    );
                  }}
                  className="h-8 w-20 rounded-lg border border-[#E5E7EB] px-2 text-right font-bold"
                />
                <span className="font-bold text-[#6B7280]">%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
