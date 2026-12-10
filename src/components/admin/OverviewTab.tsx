"use client";

import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  Clock,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

const WEEKLY_SALES = [
  { day: "Mon", gmv: 12400, profit: 1120 },
  { day: "Tue", gmv: 15800, profit: 1410 },
  { day: "Wed", gmv: 14100, profit: 1260 },
  { day: "Thu", gmv: 19200, profit: 1740 },
  { day: "Fri", gmv: 23500, profit: 2150 },
  { day: "Sat", gmv: 28900, profit: 2620 },
  { day: "Sun", gmv: 26400, profit: 2390 },
];

export function OverviewTab() {
  const { orders, products, sellers, payoutLedger, reports } = useStore();
  const [rzpStatus, setRzpStatus] = useState<{
    linked: boolean;
    mode: string;
    keyPreview: string | null;
  } | null>(null);

  useEffect(() => {
    fetch("/api/razorpay/order")
      .then((r) => r.json())
      .then((d) => setRzpStatus(d))
      .catch(() => undefined);
  }, []);

  const totalGMV = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((acc, o) => acc + o.total, 0);
  const commissionProfit = payoutLedger.reduce(
    (acc, p) => acc + p.platformCommission,
    0
  );
  const onboardingFeesCollected = sellers
    .filter((s) => s.registrationFeePaid && s.status !== "rejected")
    .reduce((acc, s) => acc + s.registrationFeeAmount, 0);
  const netPlatformProfit = commissionProfit + onboardingFeesCollected;
  const activeSellers = sellers.filter((s) => s.status === "active").length;
  const pendingSellers = sellers.filter((s) => s.status === "pending").length;
  const openReports = reports.filter(
    (r) => r.status === "Open" || r.status === "Under Review"
  ).length;
  const pendingPayoutTotal = payoutLedger
    .filter((p) => p.status === "Pending")
    .reduce((acc, p) => acc + p.netSellerPayout, 0);

  const lowStockItems = products.filter((p) =>
    p.variants.some((v) => v.stock <= 10)
  );
  const maxGmv = Math.max(...WEEKLY_SALES.map((d) => d.gmv));

  const kpis = [
    {
      label: "Total GMV (Gross Sales)",
      value: formatPrice(totalGMV),
      sub: `${orders.length} total orders`,
      icon: IndianRupee,
      bg: "bg-[#ECFDF5] text-[#0C831F]",
    },
    {
      label: "Net Platform Profit",
      value: formatPrice(netPlatformProfit),
      sub: `Comm: ${formatPrice(commissionProfit)} + Fees: ${formatPrice(onboardingFeesCollected)}`,
      icon: TrendingUp,
      bg: "bg-[#EFF6FF] text-[#2874F0]",
    },
    {
      label: "Active Sellers",
      value: String(activeSellers),
      sub: `${sellers.filter((s) => s.isOfficialVerified).length} Official Verified`,
      icon: Store,
      bg: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pending Approvals",
      value: String(pendingSellers),
      sub: "New seller applications",
      icon: Clock,
      bg: "bg-[#FFF7ED] text-[#FF9900]",
    },
    {
      label: "Open Reports",
      value: String(openReports),
      sub: "Needs moderation review",
      icon: AlertOctagon,
      bg: "bg-red-50 text-red-600",
    },
    {
      label: "Pending Seller Payouts",
      value: formatPrice(pendingPayoutTotal),
      sub: `${payoutLedger.filter((p) => p.status === "Pending").length} unsettled orders`,
      icon: Wallet,
      bg: "bg-purple-50 text-purple-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#6B7280]">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${kpi.bg}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-xl font-extrabold text-[#111827]">
                {kpi.value}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#6B7280]">
                {kpi.sub}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#111827]">
                Weekly Marketplace GMV & Commission Profit
              </h3>
              <p className="text-xs text-[#6B7280]">
                Green: Gross Sales • Blue: Platform Commission
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#0C831F]">
              <ShieldCheck className="h-3.5 w-3.5" /> Multi-Vendor Live
            </span>
          </div>

          <div className="flex h-52 items-end justify-between gap-2 pt-4">
            {WEEKLY_SALES.map((d) => {
              const gmvPct = Math.round((d.gmv / maxGmv) * 100);
              return (
                <div
                  key={d.day}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-[10px] font-bold text-[#6B7280]">
                    {formatPrice(d.gmv)}
                  </span>
                  <div className="flex h-36 w-full items-end gap-1 rounded-t-xl bg-[#F4F6F8] p-1">
                    <div
                      className="flex-1 rounded-t-md bg-[#0C831F]"
                      style={{ height: `${gmvPct}%` }}
                    />
                    <div
                      className="w-2 rounded-t-md bg-[#2874F0]"
                      style={{ height: `${Math.max(12, Math.round(gmvPct * 0.25))}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#111827]">
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <h3 className="text-sm font-extrabold text-[#111827]">
            Low Stock Alerts Across Sellers
          </h3>
          <p className="mb-3 text-xs text-[#6B7280]">
            SKUs with ≤ 10 units remaining
          </p>
          <div className="max-h-56 space-y-2 overflow-y-auto">
            {lowStockItems.length === 0 ? (
              <p className="text-xs font-semibold text-[#0C831F]">
                All seller SKUs are well stocked!
              </p>
            ) : (
              lowStockItems.map((p) => {
                const lowVar = p.variants.find((v) => v.stock <= 10);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-2.5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-bold text-[#111827]">
                        {p.title}
                      </p>
                      <p className="text-[#6B7280]">{lowVar?.label}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-red-50 px-2 py-1 font-extrabold text-red-600">
                      {lowVar?.stock} left
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Razorpay Gateway Link Status */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2874F0]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#111827]">
                Razorpay Payment Gateway
              </h3>
              <p className="text-[#6B7280]">
                {rzpStatus?.linked
                  ? `Connected (${rzpStatus.keyPreview}) — Live signature verification active.`
                  : "Currently running in Test Simulator Mode. Add your Razorpay keys to .env.local to go live."}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 font-extrabold ${
              rzpStatus?.linked
                ? "bg-[#ECFDF5] text-[#0C831F]"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {rzpStatus?.linked ? "LIVE RAZORPAY LINKED ✓" : "TEST SIMULATOR MODE"}
          </span>
        </div>

        {!rzpStatus?.linked && (
          <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3 font-mono text-[11px] text-[#111827]">
            <p className="mb-1 font-sans font-bold text-[#6B7280]">
              Add these keys in <code>.env.local</code> (see <code>.env.local.example</code>) and restart the server:
            </p>
            <p>RAZORPAY_KEY_ID=rzp_test_or_live_xxxx</p>
            <p>RAZORPAY_KEY_SECRET=your_razorpay_secret</p>
            <p>NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_or_live_xxxx</p>
          </div>
        )}
      </div>
    </div>
  );
}
