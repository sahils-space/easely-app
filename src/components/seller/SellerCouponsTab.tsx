"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus, Tag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Coupon, Seller } from "@/types/store";

export function SellerCouponsTab({ seller }: { seller: Seller }) {
  const { coupons, upsertCoupon, deleteCoupon } = useStore();
  const myCoupons = coupons.filter((c) => c.sellerId === seller.id);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"flat" | "percent">("flat");
  const [discountValue, setDiscountValue] = useState("50");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minOrder, setMinOrder] = useState("200");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cleanCode) {
      setError("Enter a valid alphanumeric coupon code (e.g. SAVE50).");
      return;
    }
    if (
      coupons.some(
        (c) => c.code.toUpperCase() === cleanCode && c.sellerId !== seller.id
      )
    ) {
      setError("This coupon code is already in use. Choose another code.");
      return;
    }

    const val = Math.max(1, Number(discountValue) || 1);
    const newCoupon: Coupon = {
      id: `cpn-${seller.id}-${Date.now()}`,
      code: cleanCode,
      description:
        description.trim() ||
        `${
          discountType === "flat" ? `₹${val} OFF` : `${val}% OFF`
        } at ${seller.storeName}`,
      discountType,
      discountValue: discountType === "percent" ? Math.min(90, val) : val,
      maxDiscount:
        discountType === "percent" && maxDiscount.trim()
          ? Math.max(1, Number(maxDiscount) || 0)
          : undefined,
      minOrder: Math.max(0, Number(minOrder) || 0),
      maxUses: maxUses.trim() ? Math.max(1, Number(maxUses) || 1) : undefined,
      expiresAt: expiresAt.trim() || undefined,
      isActive: true,
      sellerId: seller.id,
    };

    upsertCoupon(newCoupon);
    setCode("");
    setDescription("");
    setMaxDiscount("");
    setMaxUses("");
    setExpiresAt("");
    setStatusMsg(`Coupon ${cleanCode} created & synced globally!`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#00B14F]" />
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Coupons &amp; Offers
              </h2>
              <p className="text-xs text-[#6B7280]">
                Create store-specific promo codes valid only on {seller.storeName} items.
              </p>
            </div>
          </div>
          {statusMsg && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F9EE] px-3 py-1 text-xs font-extrabold text-[#00796B]">
              <CheckCircle2 className="h-3.5 w-3.5" /> {statusMsg}
            </span>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Coupon Code *
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
              }
              placeholder="e.g. SAVE50 or BOOK10"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-extrabold uppercase"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Discount Type
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "flat" | "percent")
              }
              className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
            >
              <option value="flat">Flat ₹ OFF</option>
              <option value="percent">Percentage (%)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              {discountType === "flat" ? "Discount Amount (₹) *" : "Discount % *"}
            </label>
            <input
              type="number"
              min={1}
              max={discountType === "percent" ? 90 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>

          {discountType === "percent" && (
            <div>
              <label className="mb-1 block font-bold text-[#374151]">
                Max Discount Cap (₹, optional)
              </label>
              <input
                type="number"
                min={1}
                placeholder="e.g. 150"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Min Order Subtotal (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Max Uses (Optional)
            </label>
            <input
              type="number"
              min={1}
              placeholder="Unlimited"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-[#374151]">
              Short Offer Note (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`e.g. Special discount on ${seller.storeName}`}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
            />
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#00B14F] px-5 text-xs font-extrabold text-white hover:bg-[#009944]"
            >
              <Plus className="h-4 w-4" /> Create Coupon
            </button>
          </div>
        </form>
      </div>

      {/* Active & Paused Coupons List */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Your Store Coupons ({myCoupons.length})
        </h3>
        {myCoupons.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No coupons created yet. Customers will not see any promo bar until you create an active coupon.
          </p>
        ) : (
          <div className="space-y-2">
            {myCoupons.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#E6F9EE] px-2.5 py-0.5 font-mono font-extrabold text-[#00796B]">
                      {c.code}
                    </span>
                    <span className="font-bold text-[#111827]">
                      {c.discountType === "flat"
                        ? `Flat ₹${c.discountValue} OFF`
                        : `${c.discountValue}% OFF${
                            c.maxDiscount ? ` (up to ₹${c.maxDiscount})` : ""
                          }`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    Min Order: ₹{c.minOrder}
                    {c.expiresAt ? ` • Expires: ${c.expiresAt}` : ""}
                    {c.maxUses ? ` • Max Uses: ${c.maxUses}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => upsertCoupon({ ...c, isActive: !c.isActive })}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      c.isActive
                        ? "bg-[#E6F9EE] text-[#00796B]"
                        : "bg-gray-100 text-[#6B7280]"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.id)}
                    aria-label={`Delete coupon ${c.code}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
