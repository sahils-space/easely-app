"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Megaphone,
  Palette,
  Plus,
  Save,
  Sliders,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { DEFAULT_COD_RULES, CodMode } from "@/lib/codRules";
import { HeroBanner } from "@/types/store";

const BANNER_PRESETS = [
  {
    label: "Royal Blue → Emerald",
    value: "linear-gradient(135deg, #1E3A8A 0%, #0C831F 100%)",
  },
  {
    label: "Fresh Green → Teal",
    value: "linear-gradient(135deg, #0C831F 0%, #0D9488 100%)",
  },
  {
    label: "Deep Slate → Indigo",
    value: "linear-gradient(135deg, #0F172A 0%, #4338CA 100%)",
  },
  {
    label: "Warm Amber → Coral",
    value: "linear-gradient(135deg, #D97706 0%, #DC2626 100%)",
  },
];

export function CustomizationSettingsTab() {
  const {
    platformSettings,
    updatePlatformSettings,
    banners,
    upsertBanner,
    setBannersOrder,
  } = useStore();

  const [appName, setAppName] = useState(platformSettings.appName);
  const [tagline, setTagline] = useState(platformSettings.tagline);
  const [supportPhone, setSupportPhone] = useState(platformSettings.supportPhone);
  const [supportWhatsApp, setSupportWhatsApp] = useState(
    platformSettings.supportWhatsApp
  );
  const [primaryColor, setPrimaryColor] = useState(platformSettings.primaryColor);
  const [announcementText, setAnnouncementText] = useState(
    platformSettings.announcementText
  );
  const [announcementEnabled, setAnnouncementEnabled] = useState(
    platformSettings.announcementEnabled
  );
  const [sellerRegistrationFee, setSellerRegistrationFee] = useState(
    String(platformSettings.sellerRegistrationFee)
  );
  const [defaultCommissionPercent, setDefaultCommissionPercent] = useState(
    String(platformSettings.defaultCommissionPercent)
  );
  const [shippingFeePerOrder, setShippingFeePerOrder] = useState(
    String(platformSettings.shippingFeePerOrder)
  );
  const [minOrderAmount, setMinOrderAmount] = useState(
    String(platformSettings.minOrderAmount)
  );
  const [showFlashDeals, setShowFlashDeals] = useState(
    platformSettings.showFlashDeals
  );
  const [showOfficialStores, setShowOfficialStores] = useState(
    platformSettings.showOfficialStores
  );
  const [groceriesEnabled, setGroceriesEnabled] = useState(
    Boolean(platformSettings.groceriesEnabled)
  );
  const [codMode, setCodMode] = useState<CodMode>(
    platformSettings.codRules?.mode ?? DEFAULT_COD_RULES.mode
  );
  const [trustedPincodesText, setTrustedPincodesText] = useState(
    (platformSettings.codRules?.trustedPincodes ?? DEFAULT_COD_RULES.trustedPincodes).join(", ")
  );
  const [maxCodAmount, setMaxCodAmount] = useState(
    platformSettings.codRules?.maxCodAmount
      ? String(platformSettings.codRules.maxCodAmount)
      : ""
  );
  const [codHandlingFee, setCodHandlingFee] = useState(
    String(platformSettings.codRules?.codHandlingFee ?? 0)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // Banner creation state
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerBadge, setBannerBadge] = useState("FEATURED");
  const [bannerCtaText, setBannerCtaText] = useState("Shop Now");
  const [bannerCtaLink, setBannerCtaLink] = useState("/categories");
  const [bannerBg, setBannerBg] = useState(BANNER_PRESETS[0].value);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings({
      appName: appName.trim() || "Easely",
      tagline: tagline.trim() || "Fast Dispatch & Everything Else",
      supportPhone: supportPhone.trim() || "+91 96226 05714",
      supportWhatsApp: supportWhatsApp.trim() || "919622605714",
      primaryColor: primaryColor || "#0C831F",
      announcementText: announcementText.trim(),
      announcementEnabled,
      sellerRegistrationFee: Math.max(0, Number(sellerRegistrationFee) || 99),
      defaultCommissionPercent: Math.min(
        50,
        Math.max(0, Number(defaultCommissionPercent) || 5)
      ),
      shippingFeePerOrder: Math.max(0, Number(shippingFeePerOrder) || 80),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 99),
      showFlashDeals,
      showOfficialStores,
      groceriesEnabled,
      codRules: {
        mode: codMode,
        trustedPincodes: trustedPincodesText
          .split(/[,\s]+/)
          .map((p) => p.trim())
          .filter(Boolean),
        maxCodAmount: maxCodAmount.trim()
          ? Math.max(1, Number(maxCodAmount) || 0)
          : null,
        codHandlingFee: Math.max(0, Number(codHandlingFee) || 0),
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim()) return;
    const created: HeroBanner = {
      id: `bnr-${Date.now()}`,
      title: bannerTitle.trim(),
      subtitle:
        bannerSubtitle.trim() || "Curated deals across verified local stores.",
      badge: bannerBadge.trim() || "PROMO",
      ctaText: bannerCtaText.trim() || "Shop Now",
      ctaLink: bannerCtaLink.trim() || "/categories",
      bgGradient: bannerBg,
      isActive: true,
    };
    upsertBanner(created);
    setBannerTitle("");
    setBannerSubtitle("");
  };

  const moveBanner = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setBannersOrder(next);
  };

  return (
    <div className="space-y-6">
      {/* 1. Live Brand & Pricing Rules Editor */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-[#2874F0]" />
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Platform Brand, Announcement &amp; Pricing Rules
              </h2>
              <p className="text-xs text-[#6B7280]">
                Updates apply immediately to the live storefront, header, and seller tools.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#0C831F]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Settings Saved Live
              </span>
            )}
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096A19]"
            >
              <Save className="h-3.5 w-3.5" /> Save Settings
            </button>
          </div>
        </div>

        {/* Brand & Theme */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#374151]">App Name</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Support Phone
            </label>
            <input
              type="text"
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Primary Theme Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-[#E5E7EB] p-0.5"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-2.5 font-mono text-xs uppercase"
              />
            </div>
          </div>
        </div>

        {/* Top Announcement Bar */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111827]">
              <Megaphone className="h-4 w-4 text-[#2874F0]" /> Top Storefront
              Announcement Bar
            </span>
            <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#111827]">
              <input
                type="checkbox"
                checked={announcementEnabled}
                onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#0C831F]"
              />
              Show Announcement Bar on Storefront
            </label>
          </div>
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="e.g. Grand Opening Offer: Free Delivery Above ₹1,299 across Kashmir!"
            className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-semibold"
          />
        </div>

        {/* Pricing Rules */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Seller Onboarding Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={sellerRegistrationFee}
              onChange={(e) => setSellerRegistrationFee(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Default Commission (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={defaultCommissionPercent}
              onChange={(e) => setDefaultCommissionPercent(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Default Shipping Charge (₹)
            </label>
            <input
              type="number"
              min={0}
              value={shippingFeePerOrder}
              onChange={(e) => setShippingFeePerOrder(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#374151]">
              Min Order Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
            />
          </div>
        </div>

        {/* Homepage Featured Section Toggles */}
        <div className="flex flex-wrap gap-4 border-t border-[#E5E7EB] pt-3 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#111827]">
            <input
              type="checkbox"
              checked={showFlashDeals}
              onChange={(e) => setShowFlashDeals(e.target.checked)}
              className="h-4 w-4 accent-[#0C831F]"
            />
            Show Flash Deals Section on Homepage
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#111827]">
            <input
              type="checkbox"
              checked={showOfficialStores}
              onChange={(e) => setShowOfficialStores(e.target.checked)}
              className="h-4 w-4 accent-[#0C831F]"
            />
            Show Official Brand Stores Strip on Homepage
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#111827]">
            <input
              type="checkbox"
              checked={groceriesEnabled}
              onChange={(e) => setGroceriesEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#0C831F]"
            />
            Enable Groceries Category on Storefront
          </label>
        </div>

        {/* COD Rules Panel */}
        <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-extrabold text-[#111827]">
                Smart COD Controls by Pincode
              </p>
              <p className="text-[11px] text-[#6B7280]">
                Control where Cash on Delivery is allowed and optional caps/fees.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCodMode("all")}
                className={`rounded-lg px-3 py-1.5 font-extrabold ${
                  codMode === "all"
                    ? "bg-[#0C831F] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#374151]"
                }`}
              >
                Allow COD Everywhere
              </button>
              <button
                type="button"
                onClick={() => setCodMode("trusted_only")}
                className={`rounded-lg px-3 py-1.5 font-extrabold ${
                  codMode === "trusted_only"
                    ? "bg-[#0C831F] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#374151]"
                }`}
              >
                Trusted Pincodes Only
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-[#374151]">
                Trusted COD Pincodes
              </label>
              <input
                type="text"
                value={trustedPincodesText}
                onChange={(e) => setTrustedPincodesText(e.target.value)}
                placeholder="193121, 190001"
                className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#374151]">
                Max COD Order Value (₹, optional)
              </label>
              <input
                type="number"
                min={0}
                value={maxCodAmount}
                onChange={(e) => setMaxCodAmount(e.target.value)}
                placeholder="No cap (e.g. 2000)"
                className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#374151]">
                COD Handling Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={codHandlingFee}
                onChange={(e) => setCodHandlingFee(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
              />
            </div>
          </div>
        </div>
      </form>

      {/* 2. Homepage Hero Carousel Banners Manager */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
          <Palette className="h-5 w-5 text-[#0C831F]" />
          <div>
            <h2 className="text-base font-extrabold text-[#111827]">
              Homepage Hero Carousel Banners
            </h2>
            <p className="text-xs text-[#6B7280]">
              Add, reorder, or toggle homepage hero banners live.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddBanner}
          className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs sm:grid-cols-6"
        >
          <input
            type="text"
            placeholder="Banner Title *"
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold sm:col-span-2"
          />
          <input
            type="text"
            placeholder="Subtitle"
            value={bannerSubtitle}
            onChange={(e) => setBannerSubtitle(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 sm:col-span-2"
          />
          <input
            type="text"
            placeholder="Badge (e.g. SALE)"
            value={bannerBadge}
            onChange={(e) => setBannerBadge(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-bold"
          />
          <input
            type="text"
            placeholder="CTA Text"
            value={bannerCtaText}
            onChange={(e) => setBannerCtaText(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold"
          />
          <input
            type="text"
            placeholder="CTA Link (e.g. /shop/jk-study-hub)"
            value={bannerCtaLink}
            onChange={(e) => setBannerCtaLink(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 sm:col-span-2"
          />
          <select
            value={bannerBg}
            onChange={(e) => setBannerBg(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold sm:col-span-2"
          >
            {BANNER_PRESETS.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#2874F0] px-3 font-extrabold text-white hover:bg-[#1D5ED8] sm:col-span-2"
          >
            <Plus className="h-4 w-4" /> Add Hero Banner
          </button>
        </form>

        <div className="space-y-2">
          {banners.map((b, idx) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-3 text-xs"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="h-10 w-16 shrink-0 rounded-lg border border-black/10"
                  style={{ background: b.bgGradient }}
                />
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-[#111827]">
                    <span className="mr-1.5 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-bold text-[#2874F0]">
                      {b.badge}
                    </span>
                    {b.title}
                  </p>
                  <p className="truncate text-[#6B7280]">
                    {b.subtitle} • {b.ctaText} → <code>{b.ctaLink}</code>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveBanner(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move banner up"
                  className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#374151] hover:bg-[#F4F6F8] disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBanner(idx, 1)}
                  disabled={idx === banners.length - 1}
                  aria-label="Move banner down"
                  className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#374151] hover:bg-[#F4F6F8] disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => upsertBanner({ ...b, isActive: !b.isActive })}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold ${
                    b.isActive
                      ? "bg-[#ECFDF5] text-[#0C831F]"
                      : "bg-gray-100 text-[#6B7280]"
                  }`}
                >
                  {b.isActive ? (
                    <>
                      <Eye className="h-3 w-3" /> Active
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" /> Hidden
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
