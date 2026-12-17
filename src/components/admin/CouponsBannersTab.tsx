"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function CouponsBannersTab() {
  const { coupons, banners, upsertCoupon, upsertBanner } = useStore();

  const [code, setCode] = useState("");
  const [desc, setDesc] = useState("");
  const [discountType, setDiscountType] = useState<"flat" | "percent">("flat");
  const [discountValue, setDiscountValue] = useState("50");
  const [minOrder, setMinOrder] = useState("1299");

  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSub, setBannerSub] = useState("");

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    upsertCoupon({
      id: `cpn-${Date.now()}`,
      code: code.trim().toUpperCase(),
      description: desc.trim() || "Special Store Offer",
      discountType,
      discountValue: Number(discountValue) || 25,
      minOrder: Number(minOrder) || 0,
      isActive: true,
    });
    setCode("");
    setDesc("");
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim()) return;
    upsertBanner({
      id: `bnr-${Date.now()}`,
      title: bannerTitle.trim(),
      subtitle: bannerSub.trim() || "Limited-time offers across all categories.",
      badge: "PROMO",
      ctaText: "Shop Now",
      ctaLink: "/categories",
      bgGradient: "linear-gradient(135deg, #0C831F 0%, #2874F0 100%)",
      isActive: true,
    });
    setBannerTitle("");
    setBannerSub("");
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Coupons */}
      <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Promo Codes & Coupons
        </h3>

        <form onSubmit={handleAddCoupon} className="grid grid-cols-2 gap-2 text-xs">
          <input
            type="text"
            placeholder="Code (e.g. MEGA75)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 font-bold uppercase"
          />
          <input
            type="text"
            placeholder="Description"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] px-2.5"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "flat" | "percent")}
            className="h-9 rounded-lg border border-[#E5E7EB] px-2.5"
          >
            <option value="flat">Flat (₹)</option>
            <option value="percent">Percent (%)</option>
          </select>
          <input
            type="number"
            placeholder="Value"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] px-2.5"
          />
          <input
            type="number"
            placeholder="Min Order (₹)"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] px-2.5"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#0C831F] font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Coupon
          </button>
        </form>

        <div className="space-y-2">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-xs"
            >
              <div>
                <p className="font-extrabold text-[#111827]">{c.code}</p>
                <p className="text-[#6B7280]">{c.description}</p>
              </div>
              <button
                type="button"
                onClick={() => upsertCoupon({ ...c, isActive: !c.isActive })}
                className={`rounded-lg px-2.5 py-1 font-bold ${
                  c.isActive
                    ? "bg-[#ECFDF5] text-[#0C831F]"
                    : "bg-gray-100 text-[#6B7280]"
                }`}
              >
                {c.isActive ? "Active" : "Paused"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Hero Banners */}
      <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Homepage Hero Banners
        </h3>

        <form onSubmit={handleAddBanner} className="space-y-2 text-xs">
          <input
            type="text"
            placeholder="Banner Headline *"
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] px-3 font-medium"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Subtitle"
              value={bannerSub}
              onChange={(e) => setBannerSub(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-[#E5E7EB] px-3"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#2874F0] px-4 font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Banner
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-xs"
            >
              <div className="min-w-0 pr-2">
                <p className="truncate font-extrabold text-[#111827]">{b.title}</p>
                <p className="truncate text-[#6B7280]">{b.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => upsertBanner({ ...b, isActive: !b.isActive })}
                className={`shrink-0 rounded-lg px-2.5 py-1 font-bold ${
                  b.isActive
                    ? "bg-[#ECFDF5] text-[#0C831F]"
                    : "bg-gray-100 text-[#6B7280]"
                }`}
              >
                {b.isActive ? "Live" : "Hidden"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
