"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  BarChart3,
  Box,
  Lock,
  LogOut,
  MapPin,
  Package,
  Percent,
  RefreshCw,
  Store,
  Tag,
  Wallet,
} from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { SellersTab } from "@/components/admin/SellersTab";
import { CommissionsTab } from "@/components/admin/CommissionsTab";
import { ReportsTab } from "@/components/admin/ReportsTab";
import { PayoutsTab } from "@/components/admin/PayoutsTab";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { CatalogTab } from "@/components/admin/CatalogTab";
import { ZonesTab } from "@/components/admin/ZonesTab";
import { CouponsBannersTab } from "@/components/admin/CouponsBannersTab";

type AdminTab =
  | "overview"
  | "sellers"
  | "commissions"
  | "reports"
  | "payouts"
  | "orders"
  | "catalog"
  | "zones"
  | "marketing";

const ADMIN_AUTH_KEY = "omnimart_admin_auth_v1";

export default function AdminPage() {
  const { resetDemoData, sellers, reports } = useStore();
  const [isAuthed, setIsAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  useEffect(() => {
    const t = setTimeout(() => {
      setIsAuthed(window.sessionStorage.getItem(ADMIN_AUTH_KEY) === "1");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      email.trim() === appConfig.adminDemoCredentials.email &&
      password === appConfig.adminDemoCredentials.password
    ) {
      window.sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      setIsAuthed(true);
      setAuthError("");
    } else {
      setAuthError("Invalid admin credentials. Use the demo credentials below.");
    }
  };

  const handleQuickFill = () => {
    setEmail(appConfig.adminDemoCredentials.email);
    setPassword(appConfig.adminDemoCredentials.password);
    window.sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
    setIsAuthed(true);
    setAuthError("");
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    setIsAuthed(false);
  };

  if (!isAuthed) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2874F0]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#111827]">
                {appConfig.appName} Super Admin Hub
              </h1>
              <p className="text-xs text-[#6B7280]">
                Platform Owner Control Center
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-bold text-[#6B7280]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={appConfig.adminDemoCredentials.email}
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
              className="h-10 w-full rounded-xl bg-[#2874F0] font-extrabold text-white hover:bg-[#1D4ED8]"
            >
              Sign In to Super Admin Hub
            </button>
          </form>

          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F4F6F8] p-3 text-xs">
            <p className="font-bold text-[#111827]">Demo Admin Credentials:</p>
            <p className="mt-0.5 text-[#6B7280]">
              Email: <code>{appConfig.adminDemoCredentials.email}</code> • Pass:{" "}
              <code>{appConfig.adminDemoCredentials.password}</code>
            </p>
            <button
              type="button"
              onClick={handleQuickFill}
              className="mt-2 rounded-lg bg-[#0C831F] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#096A19]"
            >
              1-Click Demo Admin Login
            </button>
          </div>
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
    { id: "sellers", label: "Sellers", icon: Store, badge: pendingSellersCount },
    { id: "commissions", label: "Commissions", icon: Percent },
    { id: "reports", label: "Reports", icon: AlertOctagon, badge: openReportsCount },
    { id: "payouts", label: "Payouts", icon: Wallet },
    { id: "orders", label: "Orders", icon: Package },
    { id: "catalog", label: "Catalog", icon: Box },
    { id: "zones", label: "Zones", icon: MapPin },
    { id: "marketing", label: "Coupons & Banners", icon: Tag },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h1 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            {appConfig.appName} — Super Admin Hub
          </h1>
          <p className="text-xs text-[#6B7280]">
            Platform Owner Control Center: Sellers, Profit Margins, Moderation & Payouts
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
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock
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
      {activeTab === "sellers" && <SellersTab />}
      {activeTab === "commissions" && <CommissionsTab />}
      {activeTab === "reports" && <ReportsTab />}
      {activeTab === "payouts" && <PayoutsTab />}
      {activeTab === "orders" && <OrdersTab />}
      {activeTab === "catalog" && <CatalogTab />}
      {activeTab === "zones" && <ZonesTab />}
      {activeTab === "marketing" && <CouponsBannersTab />}
    </div>
  );
}
