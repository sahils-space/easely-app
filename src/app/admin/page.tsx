"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  BarChart3,
  Box,
  Flame,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Package,
  Percent,
  RefreshCw,
  Sliders,
  Store,
  Tag,
  Video,
  Wallet,
} from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { SellersTab } from "@/components/admin/SellersTab";
import { CommissionsTab } from "@/components/admin/CommissionsTab";
import { ReportsTab } from "@/components/admin/ReportsTab";
import { PayoutsTab } from "@/components/admin/PayoutsTab";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { CatalogTab } from "@/components/admin/CatalogTab";
import { ZonesTab } from "@/components/admin/ZonesTab";
import { CouponsBannersTab } from "@/components/admin/CouponsBannersTab";
import { CustomizationSettingsTab } from "@/components/admin/CustomizationSettingsTab";
import { VideoAdsTab } from "@/components/admin/VideoAdsTab";
import { FlashSalesTab } from "@/components/admin/FlashSalesTab";
import { QnaModerationTab } from "@/components/admin/QnaModerationTab";
import { BoostRequestsTab } from "@/components/admin/BoostRequestsTab";

type AdminTab =
  | "overview"
  | "analytics"
  | "sellers"
  | "commissions"
  | "reports"
  | "payouts"
  | "orders"
  | "catalog"
  | "zones"
  | "marketing"
  | "flash-sales"
  | "videos"
  | "qna"
  | "boosts"
  | "customization";

export default function AdminPage() {
  const { resetDemoData, sellers, reports } = useStore();
  const [authState, setAuthState] = useState<"checking" | "unauthenticated" | "authenticated">("checking");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; email?: string }) => {
        if (!active) return;
        if (d.authenticated) {
          setOwnerEmail(d.email || "");
          setAuthState("authenticated");
        } else {
          setAuthState("unauthenticated");
        }
      })
      .catch(() => {
        if (active) setAuthState("unauthenticated");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error || "Access denied. Invalid owner credentials.");
        return;
      }
      setOwnerEmail(data.email || email);
      setPassword("");
      setAuthState("authenticated");
    } catch {
      setAuthError("Unable to verify credentials. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => undefined);
    setAuthState("unauthenticated");
    setOwnerEmail("");
    setEmail("");
    setPassword("");
  };

  if (authState === "checking") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-xs font-semibold text-[#6B7280]">
        Verifying owner access...
      </div>
    );
  }

  // Zero data leak: render ONLY the minimal Owner Sign-In screen when unauthenticated
  if (authState !== "authenticated") {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2874F0]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#111827]">
                Owner Sign-In
              </h1>
              <p className="text-xs text-[#6B7280]">
                Restricted to platform owner only
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Owner Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter owner email"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-medium"
              />
            </div>

            {authError && (
              <p className="font-semibold text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-10 w-full rounded-xl bg-[#111827] font-extrabold text-white hover:bg-black disabled:opacity-60"
            >
              {submitting ? "Verifying..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingSellersCount = sellers.filter((s) => s.status === "pending").length;
  const openReportsCount = reports.filter(
    (r) => r.status === "Open" || r.status === "Under Review"
  ).length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "sellers", label: "Sellers", icon: Store, badge: pendingSellersCount },
    { id: "commissions", label: "Commissions", icon: Percent },
    { id: "reports", label: "Reports", icon: AlertOctagon, badge: openReportsCount },
    { id: "payouts", label: "Payouts", icon: Wallet },
    { id: "orders", label: "Orders", icon: Package },
    { id: "catalog", label: "Catalog", icon: Box },
    { id: "zones", label: "Zones", icon: MapPin },
    { id: "marketing", label: "Coupons & Banners", icon: Tag },
    { id: "flash-sales", label: "Flash Sales", icon: Flame },
    { id: "videos", label: "Video Ads", icon: Video },
    { id: "qna", label: "Product Q&A", icon: HelpCircle },
    { id: "boosts", label: "Featured Requests", icon: Megaphone },
    { id: "customization", label: "Customization & Settings", icon: Sliders },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h1 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            {appConfig.appName} — Owner Control Center
          </h1>
          <p className="text-xs text-[#6B7280]">
            Signed in as {ownerEmail} • Platform Owner Only
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/seller"
            className="rounded-xl border border-[#2874F0]/30 bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#2874F0] hover:bg-[#DBEAFE]"
          >
            Seller Portal →
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
          >
            Storefront →
          </Link>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#6B7280] hover:bg-[#F4F6F8]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Seed
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                active
                  ? "bg-[#2874F0] text-white shadow-xs"
                  : "border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F4F6F8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    active
                      ? "bg-white text-[#2874F0]"
                      : "bg-red-500 text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && <OverviewTab />}
      {activeTab === "analytics" && <AnalyticsTab />}
      {activeTab === "sellers" && <SellersTab />}
      {activeTab === "commissions" && <CommissionsTab />}
      {activeTab === "reports" && <ReportsTab />}
      {activeTab === "payouts" && <PayoutsTab />}
      {activeTab === "orders" && <OrdersTab />}
      {activeTab === "catalog" && <CatalogTab />}
      {activeTab === "zones" && <ZonesTab />}
      {activeTab === "marketing" && <CouponsBannersTab />}
      {activeTab === "flash-sales" && <FlashSalesTab />}
      {activeTab === "videos" && <VideoAdsTab />}
      {activeTab === "qna" && <QnaModerationTab />}
      {activeTab === "boosts" && <BoostRequestsTab />}
      {activeTab === "customization" && <CustomizationSettingsTab />}
    </div>
  );
}
