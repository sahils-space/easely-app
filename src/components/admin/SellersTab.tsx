"use client";

import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Eye,
  Search,
  ShieldAlert,
  Star,
  X,
  XCircle,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { Seller } from "@/types/store";

type SellerFilter =
  | "All"
  | "Payment Required"
  | "Pending Approval"
  | "Official Verified"
  | "Standard"
  | "Blocked / Suspended";

export function SellersTab() {
  const {
    sellers,
    products,
    payoutLedger,
    reports,
    approveSeller,
    rejectSeller,
    toggleSellerVerified,
    blockSeller,
    unblockSeller,
    updateSellerCommission,
    updateSellerAdminOverrides,
  } = useStore();

  const [filter, setFilter] = useState<SellerFilter>("All");
  const [search, setSearch] = useState("");
  const [drawerSellerId, setDrawerSellerId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<Seller | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [commissionDrafts, setCommissionDrafts] = useState<Record<string, string>>({});
  const [savedCommId, setSavedCommId] = useState<string | null>(null);
  const [shippingOverrideDraft, setShippingOverrideDraft] = useState<string>("");
  const [adminNotesDraft, setAdminNotesDraft] = useState<string>("");
  const [overrideSaved, setOverrideSaved] = useState(false);

  const drawerSeller = useMemo(
    () => sellers.find((s) => s.id === drawerSellerId) ?? null,
    [sellers, drawerSellerId]
  );

  const handleSaveCommission = (sellerId: string, fallbackPct?: number) => {
    const raw =
      commissionDrafts[sellerId] ??
      (fallbackPct !== undefined ? String(fallbackPct) : "");
    const trimmed = raw.trim();
    if (!trimmed) {
      updateSellerCommission(sellerId, undefined);
    } else {
      const parsed = Number(trimmed);
      if (Number.isNaN(parsed)) return;
      const clamped = Math.min(50, Math.max(0, Math.round(parsed * 100) / 100));
      updateSellerCommission(sellerId, clamped);
      setCommissionDrafts((prev) => ({ ...prev, [sellerId]: String(clamped) }));
    }
    setSavedCommId(sellerId);
    setTimeout(() => setSavedCommId(null), 2000);
  };

  const handleResetCommission = (sellerId: string) => {
    updateSellerCommission(sellerId, undefined);
    setCommissionDrafts((prev) => {
      const next = { ...prev };
      delete next[sellerId];
      return next;
    });
    setSavedCommId(sellerId);
    setTimeout(() => setSavedCommId(null), 2000);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellers.filter((s) => {
      if (filter === "Payment Required" && s.status !== "payment_required")
        return false;
      if (filter === "Pending Approval" && s.status !== "pending") return false;
      if (
        filter === "Official Verified" &&
        !(s.status === "active" && s.isOfficialVerified)
      )
        return false;
      if (
        filter === "Standard" &&
        !(s.status === "active" && !s.isOfficialVerified)
      )
        return false;
      if (
        filter === "Blocked / Suspended" &&
        s.status !== "blocked" &&
        s.status !== "rejected"
      )
        return false;

      if (!q) return true;
      return (
        s.storeName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q) ||
        s.phone.includes(q)
      );
    });
  }, [sellers, filter, search]);

  const handleConfirmBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTarget) return;
    blockSeller(
      blockTarget.id,
      blockReason.trim() || "Policy violation / quality complaints."
    );
    setBlockTarget(null);
    setBlockReason("");
  };

  const sellerStats = (sellerId: string) => {
    const skuCount = products.filter((p) => p.sellerId === sellerId).length;
    const grossSales = payoutLedger
      .filter((p) => p.sellerId === sellerId)
      .reduce((acc, p) => acc + p.grossAmount, 0);
    const reportCount = reports.filter((r) => r.sellerId === sellerId).length;
    return { skuCount, grossSales, reportCount };
  };

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            "All",
            "Payment Required",
            "Pending Approval",
            "Official Verified",
            "Standard",
            "Blocked / Suspended",
          ] as const
        ).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filter === tab
                ? "bg-[#111827] text-white"
                : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sellers by store name, owner, district, or phone..."
            className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-9 pr-3 text-xs font-medium focus:border-[#0C831F] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Seller Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
            <tr>
              <th className="p-3">Seller Store</th>
              <th className="p-3">Location & Category</th>
              <th className="p-3">Fee Status & Ref</th>
              <th className="p-3">Status & Badge</th>
              <th className="p-3">Commission (%)</th>
              <th className="p-3">Sales / SKUs</th>
              <th className="p-3 text-right">1-Click Admin Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((s) => {
              const stats = sellerStats(s.id);
              return (
                <tr key={s.id} className="hover:bg-[#F4F6F8]/60">
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-[#111827]">
                        {s.storeName}
                      </span>
                      {s.isOfficialVerified && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-extrabold text-[#2874F0]">
                          <BadgeCheck className="h-3 w-3" /> Official Verified
                        </span>
                      )}
                    </div>
                    <p className="text-[#6B7280]">
                      {s.ownerName} • {s.phone}
                    </p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold text-[#111827]">
                      {s.district} ({s.pincode})
                    </p>
                    <p className="capitalize text-[#6B7280]">
                      {s.primaryCategory}
                    </p>
                  </td>
                  <td className="p-3">
                    {s.status === "payment_required" || !s.registrationFeePaid ? (
                      <span className="inline-block rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">
                        Unpaid (₹{s.registrationFeeAmount})
                      </span>
                    ) : s.status === "pending" ? (
                      <div>
                        <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          ₹{s.registrationFeeAmount} Paid - Verify
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#6B7280]">
                          {s.feePaymentMethod}: {s.feeTransactionRef}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <span className="inline-block rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#0C831F]">
                          Verified & Active
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#6B7280]">
                          {s.feeTransactionRef}
                        </p>
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        s.status === "active"
                          ? "bg-[#ECFDF5] text-[#0C831F]"
                          : s.status === "pending"
                            ? "bg-amber-50 text-amber-700"
                            : s.status === "payment_required"
                              ? "bg-orange-50 text-orange-700"
                              : "bg-red-50 text-red-600"
                      }`}
                    >
                      {s.status.replace("_", " ")}
                    </span>
                    {s.blockReason && (
                      <p className="mt-0.5 max-w-[180px] truncate text-[10px] text-red-600">
                        {s.blockReason}
                      </p>
                    )}
                  </td>
                  <td className="p-3">
                    {(() => {
                      const hasCustom =
                        s.customCommissionPct !== undefined &&
                        s.customCommissionPct !== null;
                      const activePct = hasCustom
                        ? s.customCommissionPct!
                        : appConfig.defaultCommissionPercent;
                      const draft =
                        commissionDrafts[s.id] ??
                        (hasCustom ? String(s.customCommissionPct) : "");
                      return (
                        <div className="space-y-1.5 min-w-[155px]">
                          <div className="flex items-center gap-1">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                hasCustom
                                  ? "bg-[#EFF6FF] text-[#2874F0]"
                                  : "bg-[#F3F4F6] text-[#4B5563]"
                              }`}
                            >
                              {activePct}% ({hasCustom ? "Custom" : "Default"})
                            </span>
                            {savedCommId === s.id && (
                              <span className="text-[10px] font-bold text-[#0C831F]">
                                Saved ✓
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={50}
                              step="0.5"
                              aria-label={`Commission percentage for ${s.storeName}`}
                              placeholder={String(appConfig.defaultCommissionPercent)}
                              value={draft}
                              onChange={(e) =>
                                setCommissionDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: e.target.value,
                                }))
                              }
                              className="h-7 w-14 rounded-lg border border-[#E5E7EB] px-1.5 text-[11px] font-bold text-[#111827] focus:border-[#2874F0] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveCommission(s.id, s.customCommissionPct)
                              }
                              className="h-7 rounded-lg bg-[#111827] px-2 text-[10px] font-bold text-white hover:bg-[#1F2937]"
                            >
                              Save
                            </button>
                            {hasCustom && (
                              <button
                                type="button"
                                onClick={() => handleResetCommission(s.id)}
                                className="h-7 rounded-lg border border-[#E5E7EB] px-1.5 text-[10px] font-bold text-[#6B7280] hover:bg-[#F4F6F8]"
                                title={`Reset to ${appConfig.defaultCommissionPercent}%`}
                              >
                                Reset to {appConfig.defaultCommissionPercent}%
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-[#111827]">
                      {formatPrice(stats.grossSales)}
                    </p>
                    <p className="text-[#6B7280]">
                      {stats.skuCount} SKUs • {s.rating.toFixed(1)}★
                    </p>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {s.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => approveSeller(s.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0C831F] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#096A19]"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Verify{" "}
                            {formatPrice(
                              s.registrationFeeAmount || appConfig.sellerRegistrationFee
                            )}{" "}
                            Payment &amp; Grant Permission
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectSeller(s.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600"
                          >
                            <XCircle className="h-3 w-3" /> Reject / Refund
                          </button>
                        </>
                      )}

                      {s.status === "active" && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleSellerVerified(s.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                              s.isOfficialVerified
                                ? "border-[#2874F0] bg-[#EFF6FF] text-[#2874F0] hover:bg-blue-100"
                                : "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F] hover:bg-emerald-100"
                            }`}
                          >
                            <BadgeCheck className="h-3 w-3" />
                            {s.isOfficialVerified
                              ? "Revoke Verified"
                              : "Make Official Verified ✓"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBlockTarget(s);
                              setBlockReason("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100"
                          >
                            <Ban className="h-3 w-3" /> Block
                          </button>
                        </>
                      )}

                      {(s.status === "blocked" || s.status === "rejected") && (
                        <button
                          type="button"
                          onClick={() => unblockSeller(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0C831F] px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Unblock
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerSellerId(s.id);
                          setShippingOverrideDraft(
                            s.customShippingFee !== undefined &&
                              s.customShippingFee !== null
                              ? String(s.customShippingFee)
                              : ""
                          );
                          setAdminNotesDraft(s.adminNotes ?? "");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11px] font-bold text-[#111827] hover:bg-[#F4F6F8]"
                      >
                        <Eye className="h-3 w-3" /> Details
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Block Reason Modal */}
      {blockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmBlock}
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-red-600 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> Block {blockTarget.storeName}
              </h3>
              <button
                type="button"
                onClick={() => setBlockTarget(null)}
                className="text-[#6B7280]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[#4B5563]">
              Blocking hides all of this seller&apos;s products from the storefront
              and locks their `/seller` portal immediately.
            </p>
            <textarea
              required
              rows={3}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Enter suspension reason (visible to seller)..."
              className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockTarget(null)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 font-bold text-[#6B7280]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2 font-extrabold text-white hover:bg-red-700"
              >
                Confirm Block
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Seller Detail Drawer */}
      {drawerSeller && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white p-5 shadow-2xl overflow-y-auto text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  {drawerSeller.storeName}
                </h3>
                <p className="text-[#6B7280]">
                  Joined {drawerSeller.joinedAt} • {drawerSeller.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerSellerId(null)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F4F6F8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#F4F6F8] p-3">
                <p className="text-[#6B7280]">Seller Rating</p>
                <p className="mt-1 flex items-center gap-1 text-base font-extrabold text-[#111827]">
                  <Star className="h-4 w-4 fill-[#FF9900] text-[#FF9900]" />
                  {drawerSeller.rating.toFixed(1)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4F6F8] p-3">
                <p className="text-[#6B7280]">Fulfillment Rate</p>
                <p className="mt-1 text-base font-extrabold text-[#0C831F]">
                  {drawerSeller.fulfillmentRate}%
                </p>
              </div>
            </div>

            {drawerSeller.status === "active" && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                <div>
                  <p className="font-bold text-[#111827]">
                    Official Store Verification
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    {drawerSeller.isOfficialVerified
                      ? "Badge active across shop, cards & homepage"
                      : "Grant Official Verified badge & homepage feature"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSellerVerified(drawerSeller.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
                    drawerSeller.isOfficialVerified
                      ? "border border-[#2874F0] bg-[#EFF6FF] text-[#2874F0] hover:bg-blue-100"
                      : "bg-[#2874F0] text-white hover:bg-[#1D5ED8]"
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {drawerSeller.isOfficialVerified
                    ? "Revoke Verified"
                    : "Make Official Verified ✓"}
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#E5E7EB] p-3 space-y-1">
              <p className="font-bold text-[#111827]">KYC & Store Details</p>
              <p>Owner: {drawerSeller.ownerName}</p>
              <p>Phone: {drawerSeller.phone}</p>
              <p>
                Location: {drawerSeller.district} ({drawerSeller.pincode})
              </p>
              <p>
                Order Notification Email:{" "}
                {drawerSeller.orderNotificationEmail || drawerSeller.email}
              </p>
              <p>
                Commission Rate:{" "}
                <span className="font-extrabold text-[#111827]">
                  {drawerSeller.customCommissionPct !== undefined &&
                  drawerSeller.customCommissionPct !== null
                    ? `${drawerSeller.customCommissionPct}% (Custom)`
                    : `${appConfig.defaultCommissionPercent}% (Default)`}
                </span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5E7EB]">
                <label className="font-bold text-[#111827]">
                  Commission (%):
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  placeholder={String(appConfig.defaultCommissionPercent)}
                  value={
                    commissionDrafts[drawerSeller.id] ??
                    (drawerSeller.customCommissionPct !== undefined &&
                    drawerSeller.customCommissionPct !== null
                      ? String(drawerSeller.customCommissionPct)
                      : "")
                  }
                  onChange={(e) =>
                    setCommissionDrafts((prev) => ({
                      ...prev,
                      [drawerSeller.id]: e.target.value,
                    }))
                  }
                  className="h-8 w-20 rounded-lg border border-[#E5E7EB] px-2 text-xs font-bold text-[#111827] focus:border-[#2874F0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveCommission(
                      drawerSeller.id,
                      drawerSeller.customCommissionPct
                    )
                  }
                  className="h-8 rounded-lg bg-[#111827] px-3 text-xs font-bold text-white hover:bg-[#1F2937]"
                >
                  Save
                </button>
                {drawerSeller.customCommissionPct !== undefined &&
                  drawerSeller.customCommissionPct !== null && (
                    <button
                      type="button"
                      onClick={() => handleResetCommission(drawerSeller.id)}
                      className="h-8 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-bold text-[#6B7280] hover:bg-[#F4F6F8]"
                    >
                      Reset to {appConfig.defaultCommissionPercent}%
                    </button>
                  )}
                {savedCommId === drawerSeller.id && (
                  <span className="font-bold text-[#0C831F]">Saved ✓</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#111827]">
                  Admin Shipping, Pinning &amp; Notes
                </p>
                {overrideSaved && (
                  <span className="font-bold text-[#0C831F]">Saved ✓</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="font-semibold text-[#374151]">
                  Shipping Override (₹):
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder={`Default (${appConfig.shippingFeePerOrder})`}
                  value={shippingOverrideDraft}
                  onChange={(e) => setShippingOverrideDraft(e.target.value)}
                  className="h-8 w-28 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs font-bold"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={Boolean(drawerSeller.pinnedToHomepage)}
                  onChange={(e) => {
                    updateSellerAdminOverrides(drawerSeller.id, {
                      pinnedToHomepage: e.target.checked,
                    });
                    setOverrideSaved(true);
                    setTimeout(() => setOverrideSaved(false), 2000);
                  }}
                  className="h-4 w-4 accent-[#0C831F]"
                />
                Pin to Homepage Official Stores
              </label>
              <div>
                <label className="mb-1 block font-semibold text-[#374151]">
                  Internal Admin Notes (Hidden from seller &amp; customers):
                </label>
                <textarea
                  rows={2}
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                  placeholder="Internal verification or logistics notes..."
                  className="w-full rounded-lg border border-[#E5E7EB] bg-white p-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const trimmed = shippingOverrideDraft.trim();
                  const fee =
                    trimmed === "" ? null : Math.max(0, Number(trimmed) || 0);
                  updateSellerAdminOverrides(drawerSeller.id, {
                    customShippingFee: fee,
                    adminNotes: adminNotesDraft.trim(),
                  });
                  setOverrideSaved(true);
                  setTimeout(() => setOverrideSaved(false), 2000);
                }}
                className="h-8 rounded-lg bg-[#111827] px-3 text-xs font-bold text-white hover:bg-[#1F2937]"
              >
                Save Overrides
              </button>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 space-y-1">
              <p className="font-bold text-[#111827]">Payout Account Details</p>
              <p>
                UPI ID:{" "}
                <span className="font-semibold">
                  {drawerSeller.payoutDetails?.upiId ||
                    drawerSeller.upiId ||
                    "Not provided"}
                </span>
              </p>
              <p>
                Bank Account:{" "}
                <span className="font-semibold">
                  {drawerSeller.payoutDetails?.bankAccount ||
                    drawerSeller.bankAccount ||
                    "Not provided"}
                </span>
              </p>
              <p>
                IFSC Code:{" "}
                <span className="font-semibold">
                  {drawerSeller.payoutDetails?.ifscCode ||
                    drawerSeller.ifscCode ||
                    "Not provided"}
                </span>
              </p>
            </div>

            <div>
              <p className="mb-1.5 font-bold text-[#111827]">
                Warnings & Report History
              </p>
              {drawerSeller.warnings.length === 0 ? (
                <p className="text-[#6B7280]">No admin warnings issued.</p>
              ) : (
                <ul className="space-y-1.5">
                  {drawerSeller.warnings.map((w, i) => (
                    <li
                      key={i}
                      className="rounded-lg bg-amber-50 p-2 text-amber-900"
                    >
                      {w}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
