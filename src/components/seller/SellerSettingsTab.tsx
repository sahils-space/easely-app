"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  ImagePlus,
  Landmark,
  Megaphone,
  Palette,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Sparkles,
  Store,
  Tag,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { resizeImageToDataUrl } from "@/lib/imageUpload";
import { CategorySlug, Seller } from "@/types/store";

const SHOP_ACCENT_PRESETS = [
  { label: "Emerald", hex: "#0C831F" },
  { label: "Trust Blue", hex: "#2874F0" },
  { label: "Indigo", hex: "#4338CA" },
  { label: "Amber", hex: "#B45309" },
  { label: "Slate", hex: "#0F172A" },
  { label: "Crimson", hex: "#BE123C" },
];

export function SellerSettingsTab({ seller }: { seller: Seller }) {
  const { categories, products, coupons, upsertCoupon, updateSellerProfile } =
    useStore();
  const myProducts = products.filter((p) => p.sellerId === seller.id && p.isActive);
  const myCoupons = coupons.filter((c) => c.sellerId === seller.id);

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
  const [shopAccentColor, setShopAccentColor] = useState(
    seller.shopAccentColor ?? "#0C831F"
  );
  const [shopAnnouncement, setShopAnnouncement] = useState(
    seller.shopAnnouncement ?? ""
  );
  const [shopAnnouncementEnabled, setShopAnnouncementEnabled] = useState(
    Boolean(seller.shopAnnouncementEnabled)
  );
  const [pinnedProductIds, setPinnedProductIds] = useState<string[]>(
    seller.pinnedProductIds ?? []
  );
  const [dispatchCutoffTime, setDispatchCutoffTime] = useState(
    seller.dispatchCutoffTime ?? "4:00 PM"
  );
  const [pauseMessage, setPauseMessage] = useState(
    seller.pauseMessage ?? "We are restocking and will reopen shortly!"
  );
  const [defaultReturnPolicy, setDefaultReturnPolicy] = useState<
    "3-Day Replacement" | "7-Day Return" | "Non-Returnable"
  >(seller.defaultReturnPolicy ?? "3-Day Replacement");
  const [gstin, setGstin] = useState(seller.gstin ?? "");
  const [invoiceThankYouNote, setInvoiceThankYouNote] = useState(
    seller.invoiceThankYouNote ?? "Thank you for shopping with us!"
  );

  // Store-specific coupon creator
  const [cpnCode, setCpnCode] = useState("");
  const [cpnType, setCpnType] = useState<"flat" | "percent">("flat");
  const [cpnVal, setCpnVal] = useState("50");
  const [cpnMin, setCpnMin] = useState("499");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleTogglePauseGlobal = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    updateSellerProfile(seller.id, {
      isPaused: nextPaused,
      pauseMessage: pauseMessage.trim(),
    });
    setSavedNotice(
      nextPaused ? "Store Paused Globally" : "Store Live Globally"
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const togglePinnedProduct = (productId: string) => {
    setPinnedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : prev.length >= 5
          ? prev
          : [...prev, productId]
    );
  };

  const handleAddSellerCoupon = () => {
    const clean = cpnCode.trim().toUpperCase();
    if (!clean) return;
    upsertCoupon({
      id: `cpn-seller-${Date.now()}`,
      code: clean,
      description: `${seller.storeName} Store Offer`,
      discountType: cpnType,
      discountValue: Math.max(1, Number(cpnVal) || 50),
      minOrder: Math.max(0, Number(cpnMin) || 0),
      isActive: true,
      sellerId: seller.id,
    });
    setCpnCode("");
  };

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
      shopAccentColor,
      shopAnnouncement: shopAnnouncement.trim(),
      shopAnnouncementEnabled,
      pinnedProductIds,
      dispatchCutoffTime: dispatchCutoffTime.trim() || "4:00 PM",
      pauseMessage: pauseMessage.trim(),
      defaultReturnPolicy,
      gstin: gstin.trim().toUpperCase() || undefined,
      invoiceThankYouNote: invoiceThankYouNote.trim(),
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

    setSavedNotice(
      isPaused ? "Store Paused Globally" : "Store Live Globally"
    );
    setTimeout(() => setSavedNotice(null), 3500);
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
                onClick={handleTogglePauseGlobal}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  isPaused
                    ? "bg-amber-600 text-white"
                    : "bg-[#ECFDF5] text-[#0C831F]"
                }`}
              >
                {isPaused ? (
                  <>
                    <PauseCircle className="h-4 w-4" /> Store Paused (Resume)
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" /> Store Live (Pause)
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Same-Day Dispatch Cutoff
                  </label>
                  <input
                    type="text"
                    value={dispatchCutoffTime}
                    onChange={(e) => setDispatchCutoffTime(e.target.value)}
                    placeholder="e.g. 4:00 PM"
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Default Return Policy
                  </label>
                  <select
                    value={defaultReturnPolicy}
                    onChange={(e) =>
                      setDefaultReturnPolicy(
                        e.target.value as
                          | "3-Day Replacement"
                          | "7-Day Return"
                          | "Non-Returnable"
                      )
                    }
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 font-semibold"
                  >
                    <option value="3-Day Replacement">3-Day Replacement</option>
                    <option value="7-Day Return">7-Day Return</option>
                    <option value="Non-Returnable">Non-Returnable</option>
                  </select>
                </div>
              </div>

              {isPaused && (
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Custom Vacation / Pause Message
                  </label>
                  <input
                    type="text"
                    value={pauseMessage}
                    onChange={(e) => setPauseMessage(e.target.value)}
                    className="h-9 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 font-medium"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    GSTIN / Business Reg (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 01AABCU9603R1ZM"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#6B7280]">
                    Invoice Thank-You Note
                  </label>
                  <input
                    type="text"
                    placeholder="Printed on packing slips"
                    value={invoiceThankYouNote}
                    onChange={(e) => setInvoiceThankYouNote(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
                  />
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

      {/* Brand Shop Appearance, Pinned Featured Products & Store Coupons */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
            <Palette className="h-4 w-4 text-[#2874F0]" /> Brand Shop Appearance
            &amp; Featured Products
          </h3>

          <div>
            <label className="mb-1.5 block font-bold text-[#6B7280]">
              Shop Accent Color
            </label>
            <div className="flex flex-wrap gap-2">
              {SHOP_ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setShopAccentColor(preset.hex)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-bold ${
                    shopAccentColor === preset.hex
                      ? "border-[#111827] bg-[#F3F4F6] text-[#111827]"
                      : "border-[#E5E7EB] bg-white text-[#6B7280]"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
                <Megaphone className="h-3.5 w-3.5 text-[#2874F0]" /> Shop
                Announcement Banner
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold">
                <input
                  type="checkbox"
                  checked={shopAnnouncementEnabled}
                  onChange={(e) => setShopAnnouncementEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0C831F]"
                />
                Enable
              </label>
            </div>
            <input
              type="text"
              value={shopAnnouncement}
              onChange={(e) => setShopAnnouncement(e.target.value)}
              placeholder="e.g. Free Gift on Orders Above ₹499!"
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-medium"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 font-bold text-[#6B7280]">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Pinned /
              Featured Products ({pinnedProductIds.length}/5)
            </label>
            {myProducts.length === 0 ? (
              <p className="text-[#6B7280]">
                Upload products first to pin featured items on your Brand Shop.
              </p>
            ) : (
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-[#E5E7EB] p-2">
                {myProducts.slice(0, 30).map((p) => {
                  const checked = pinnedProductIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-[#F9FAFB]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePinnedProduct(p.id)}
                        className="h-3.5 w-3.5 accent-[#0C831F]"
                      />
                      <span className="truncate font-semibold text-[#111827]">
                        {p.title}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Seller Promo Coupons */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
            <Tag className="h-4 w-4 text-[#0C831F]" /> Store-Specific Promo
            Coupons
          </h3>
          <p className="text-[#6B7280]">
            Create discount codes valid exclusively on {seller.storeName} items.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Code (e.g. STUDY50)"
              value={cpnCode}
              onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
              className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 font-bold uppercase"
            />
            <select
              value={cpnType}
              onChange={(e) => setCpnType(e.target.value as "flat" | "percent")}
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold"
            >
              <option value="flat">Flat ₹ Off</option>
              <option value="percent">% Off</option>
            </select>
            <input
              type="number"
              min={1}
              placeholder="Discount Value"
              value={cpnVal}
              onChange={(e) => setCpnVal(e.target.value)}
              className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 font-bold"
            />
            <input
              type="number"
              min={0}
              placeholder="Min Order (₹)"
              value={cpnMin}
              onChange={(e) => setCpnMin(e.target.value)}
              className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 font-bold"
            />
            <button
              type="button"
              onClick={handleAddSellerCoupon}
              className="col-span-2 inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#2874F0] font-extrabold text-white hover:bg-[#1D5ED8]"
            >
              <Plus className="h-3.5 w-3.5" /> Create Store Coupon
            </button>
          </div>

          <div className="space-y-1.5">
            {myCoupons.length === 0 ? (
              <p className="text-[#6B7280]">No store-specific coupons yet.</p>
            ) : (
              myCoupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-2.5"
                >
                  <div>
                    <p className="font-extrabold text-[#111827]">{c.code}</p>
                    <p className="text-[11px] text-[#6B7280]">
                      {c.discountType === "flat"
                        ? `₹${c.discountValue} OFF`
                        : `${c.discountValue}% OFF`}{" "}
                      • Min ₹{c.minOrder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => upsertCoupon({ ...c, isActive: !c.isActive })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      c.isActive
                        ? "bg-[#ECFDF5] text-[#0C831F]"
                        : "bg-gray-100 text-[#6B7280]"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        {savedNotice ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0C831F]">
            <CheckCircle2 className="h-4 w-4" /> {savedNotice}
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
