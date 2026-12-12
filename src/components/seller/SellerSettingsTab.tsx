"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  ImagePlus,
  Landmark,
  PauseCircle,
  PlayCircle,
  Save,
  Store,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { resizeImageToDataUrl } from "@/lib/imageUpload";
import { CategorySlug, Seller } from "@/types/store";

export function SellerSettingsTab({ seller }: { seller: Seller }) {
  const { categories, updateSellerProfile } = useStore();

  const [storeName, setStoreName] = useState(seller.storeName);
  const [bio, setBio] = useState(seller.bio ?? "");
  const [pickupAddress, setPickupAddress] = useState(
    seller.pickupAddress ?? `${seller.district}, ${seller.pincode}`
  );
  const [district, setDistrict] = useState(seller.district);
  const [pincode, setPincode] = useState(seller.pincode);
  const [primaryCategory, setPrimaryCategory] = useState<CategorySlug>(
    seller.primaryCategory
  );
  const [logoUrl, setLogoUrl] = useState(seller.logoUrl ?? "");
  const [bannerUrl, setBannerUrl] = useState(seller.bannerUrl ?? "");
  const [isPaused, setIsPaused] = useState(Boolean(seller.isPaused));
  const [dispatchTime, setDispatchTime] = useState<"Same Day" | "24 Hrs" | "48 Hrs">(
    seller.dispatchTime ?? "24 Hrs"
  );
  const [upiId, setUpiId] = useState(seller.payoutDetails?.upiId ?? seller.upiId ?? "");
  const [bankAccount, setBankAccount] = useState(
    seller.payoutDetails?.bankAccount ?? seller.bankAccount ?? ""
  );
  const [ifscCode, setIfscCode] = useState(
    seller.payoutDetails?.ifscCode ?? seller.ifscCode ?? ""
  );
  const [orderNotificationEmail, setOrderNotificationEmail] = useState(
    seller.orderNotificationEmail ?? seller.email
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleUploadAsset = async (
    files: FileList | null,
    target: "logo" | "banner"
  ) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const dataUrl = await resizeImageToDataUrl(
        file,
        target === "logo" ? 320 : 1200
      );
      if (target === "logo") setLogoUrl(dataUrl);
      else setBannerUrl(dataUrl);
    } catch {
      // ignore invalid image
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUpi = upiId.trim() || undefined;
    const cleanBank = bankAccount.trim() || undefined;
    const cleanIfsc = ifscCode.trim().toUpperCase() || undefined;
    const cleanNotifEmail =
      orderNotificationEmail.trim().toLowerCase() || seller.email;

    updateSellerProfile(seller.id, {
      storeName: storeName.trim() || seller.storeName,
      bio: bio.trim(),
      pickupAddress: pickupAddress.trim(),
      district: district.trim() || seller.district,
      pincode: pincode.trim() || seller.pincode,
      primaryCategory,
      logoUrl: logoUrl || undefined,
      bannerUrl: bannerUrl || undefined,
      isPaused,
      dispatchTime,
      upiId: cleanUpi,
      bankAccount: cleanBank,
      ifscCode: cleanIfsc,
      orderNotificationEmail: cleanNotifEmail,
      payoutDetails: {
        upiId: cleanUpi,
        bankAccount: cleanBank,
        ifscCode: cleanIfsc,
        updatedAt: new Date().toISOString(),
      },
    });

    if (cleanUpi || cleanBank || cleanIfsc) {
      fetch("/api/notifications/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "seller_payout_updated",
          seller: {
            id: seller.id,
            storeName: storeName.trim() || seller.storeName,
            ownerName: seller.ownerName,
            phone: seller.phone,
            email: seller.email,
            orderNotificationEmail: cleanNotifEmail,
            upiId: cleanUpi,
            bankAccount: cleanBank,
            ifscCode: cleanIfsc,
          },
        }),
      }).catch(() => undefined);
    }

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Live Storefront Brand Preview */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="relative h-28 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0C831F] sm:h-36">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt="Store banner"
              className="h-full w-full object-cover opacity-90"
            />
          )}
          <label className="absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-black/60 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs hover:bg-black/80">
            <ImagePlus className="h-3.5 w-3.5" /> Change Banner
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUploadAsset(e.target.files, "banner")}
            />
          </label>
          {bannerUrl && (
            <button
              type="button"
              onClick={() => setBannerUrl("")}
              className="absolute left-3 top-3 rounded-lg bg-black/60 p-1 text-white"
              title="Remove banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5">
          <div className="-mt-8 flex items-end gap-3.5">
            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#ECFDF5] shadow-md">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-8 w-8 text-[#0C831F]" />
              )}
              <label
                title="Upload Store Logo"
                className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/45 text-[10px] font-extrabold text-white opacity-0 transition hover:opacity-100"
              >
                Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadAsset(e.target.files, "logo")}
                />
              </label>
            </div>
            <div className="pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#111827]">
                  {storeName || seller.storeName}
                </h2>
                {seller.isOfficialVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-[#2874F0]">
                    <BadgeCheck className="h-3 w-3" /> Official Verified
                  </span>
                )}
                {isPaused && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                    Vacation Paused
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B7280]">
                {bio || "Add a store tagline or bio for your customers"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#F9FAFB]">
              <ImagePlus className="h-3.5 w-3.5 text-[#0C831F]" /> Upload Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUploadAsset(e.target.files, "logo")}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl("")}
                className="rounded-xl border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
              >
                Remove Logo
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Store Profile & Operational Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
            <Building2 className="h-4 w-4 text-[#0C831F]" /> Store Profile &amp;
            Pickup Address
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Store Name *
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Business Category
              </label>
              <select
                value={primaryCategory}
                onChange={(e) =>
                  setPrimaryCategory(e.target.value as CategorySlug)
                }
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-semibold"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#6B7280]">
              Store Bio / Tagline
            </label>
            <input
              type="text"
              placeholder="e.g. Fresh Kashmiri orchard produce & daily essentials"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#6B7280]">
              Pickup Address
            </label>
            <textarea
              rows={2}
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                District / City
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Pincode
              </label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>
          </div>
        </div>

        {/* Operational Controls & Payout Bank/UPI */}
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
              <Clock className="h-4 w-4 text-[#2874F0]" /> Operational Controls
            </h3>

            <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              <div>
                <p className="font-extrabold text-[#111827]">
                  Vacation / Pause Store Mode
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  Temporarily hide all your products from customers without deleting
                  them.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPaused((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  isPaused
                    ? "bg-amber-600 text-white"
                    : "bg-[#ECFDF5] text-[#0C831F]"
                }`}
              >
                {isPaused ? (
                  <>
                    <PauseCircle className="h-4 w-4" /> Store Paused
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" /> Store Live
                  </>
                )}
              </button>
            </div>

            <div>
              <label className="mb-1.5 block font-bold text-[#6B7280]">
                Default Dispatch Time
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Same Day", "24 Hrs", "48 Hrs"] as const).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setDispatchTime(slot)}
                    className={`h-9 rounded-xl border text-xs font-extrabold transition ${
                      dispatchTime === slot
                        ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                        : "border-[#E5E7EB] bg-white text-[#6B7280]"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
              <Landmark className="h-4 w-4 text-[#0C831F]" /> Payout Bank / UPI
              Details
            </h3>

            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Order Notification Email (Receives new order alerts)
              </label>
              <input
                type="email"
                required
                placeholder="e.g. orders@yourstore.com"
                value={orderNotificationEmail}
                onChange={(e) => setOrderNotificationEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                UPI ID (Instant Settlements)
              </label>
              <input
                type="text"
                placeholder="e.g. yourstore@okicici"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  placeholder="Account No."
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#6B7280]">
                  IFSC Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. JAKA0PATTAN"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium uppercase"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        {savedNotice ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0C831F]">
            <CheckCircle2 className="h-4 w-4" /> Store settings &amp; branding saved
            live!
          </span>
        ) : (
          <span className="text-xs text-[#6B7280]">
            Changes apply immediately across your storefront listings.
          </span>
        )}
        <button
          type="submit"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0C831F] px-5 text-xs font-extrabold text-white hover:bg-[#096A19]"
        >
          <Save className="h-4 w-4" /> Save Store Settings
        </button>
      </div>
    </form>
  );
}
