"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CreditCard,
  MapPin,
  Package,
  Share2,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

type TimeRange = "today" | "7d" | "30d" | "all";

export function AnalyticsTab() {
  const { orders, payoutLedger, sellers } = useStore();
  const [range, setRange] = useState<TimeRange>("all");
  const [nowMs] = useState(() => Date.now());

  const filteredOrders = useMemo(() => {
    const startOfToday = new Date(nowMs);
    startOfToday.setHours(0, 0, 0, 0);

    return orders.filter((o) => {
      if (o.status === "Cancelled") return false;
      if (range === "all") return true;
      const ts = new Date(o.createdAt).getTime();
      if (Number.isNaN(ts)) return false;
      if (range === "today") return ts >= startOfToday.getTime();
      if (range === "7d") return ts >= nowMs - 7 * 24 * 60 * 60 * 1000;
      return ts >= nowMs - 30 * 24 * 60 * 60 * 1000;
    });
  }, [orders, range, nowMs]);

  const metrics = useMemo(() => {
    const orderIds = new Set(filteredOrders.map((o) => o.id));
    const grossSales = filteredOrders.reduce((s, o) => s + (o.total || 0), 0);
    const totalOrders = filteredOrders.length;
    const netCommission = payoutLedger
      .filter((p) => orderIds.has(p.orderId))
      .reduce((s, p) => s + (p.platformCommission || 0), 0);
    const aov = totalOrders > 0 ? Math.round(grossSales / totalOrders) : 0;

    const codCount = filteredOrders.filter((o) => o.paymentMethod === "COD").length;
    const onlineCount = totalOrders - codCount;
    const codPct = totalOrders > 0 ? Math.round((codCount / totalOrders) * 100) : 0;
    const onlinePct = totalOrders > 0 ? 100 - codPct : 0;

    const productMap = new Map<string, { title: string; qty: number; revenue: number }>();
    const sellerMap = new Map<string, { name: string; orders: number; revenue: number }>();
    const pincodeMap = new Map<string, { pincode: string; orders: number; revenue: number }>();
    const sourceMap = new Map<string, { source: string; orders: number; revenue: number }>();

    for (const o of filteredOrders) {
      for (const item of o.items) {
        const cur = productMap.get(item.productId) ?? {
          title: item.title,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.price * item.quantity;
        productMap.set(item.productId, cur);
      }

      const sid = o.sellerId || o.items[0]?.sellerId || "unknown";
      const sellerName =
        sellers.find((s) => s.id === sid)?.storeName || "Marketplace Seller";
      const sCur = sellerMap.get(sid) ?? { name: sellerName, orders: 0, revenue: 0 };
      sCur.orders += 1;
      sCur.revenue += o.total;
      sellerMap.set(sid, sCur);

      const pin = (o.address?.pincode || "Unknown").trim() || "Unknown";
      const pCur = pincodeMap.get(pin) ?? { pincode: pin, orders: 0, revenue: 0 };
      pCur.orders += 1;
      pCur.revenue += o.total;
      pincodeMap.set(pin, pCur);

      const src = o.referralSource || "Direct / Organic";
      const rCur = sourceMap.get(src) ?? { source: src, orders: 0, revenue: 0 };
      rCur.orders += 1;
      rCur.revenue += o.total;
      sourceMap.set(src, rCur);
    }

    return {
      grossSales,
      totalOrders,
      netCommission,
      aov,
      codCount,
      onlineCount,
      codPct,
      onlinePct,
      topProducts: [...productMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      topSellers: [...sellerMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      topPincodes: [...pincodeMap.values()].sort((a, b) => b.orders - a.orders).slice(0, 6),
      sources: [...sourceMap.values()].sort((a, b) => b.orders - a.orders),
    };
  }, [filteredOrders, payoutLedger, sellers]);

  return (
    <div className="space-y-5">
      {/* Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
            <BarChart3 className="h-4 w-4 text-[#00796B]" />
            Owner Growth &amp; Revenue Analytics
          </h2>
          <p className="text-xs text-[#6B7280]">
            Real-time metrics computed from non-cancelled server orders.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-1 text-xs font-extrabold">
          {(
            [
              { id: "today", label: "Today" },
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
              { id: "all", label: "All Time" },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                range === r.id
                  ? "bg-[#00796B] text-white shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#6B7280]">
            <TrendingUp className="h-3.5 w-3.5 text-[#00B14F]" /> Gross Sales
          </p>
          <p className="mt-1.5 text-xl font-black text-[#111827]">
            {formatPrice(metrics.grossSales)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#6B7280]">
            <Package className="h-3.5 w-3.5 text-[#1E88E5]" /> Total Orders
          </p>
          <p className="mt-1.5 text-xl font-black text-[#111827]">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#6B7280]">
            <Wallet className="h-3.5 w-3.5 text-[#00796B]" /> Net Commission
          </p>
          <p className="mt-1.5 text-xl font-black text-[#00B14F]">
            {formatPrice(metrics.netCommission)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#6B7280]">
            <CreditCard className="h-3.5 w-3.5 text-[#F59E0B]" /> Avg Order Value
          </p>
          <p className="mt-1.5 text-xl font-black text-[#111827]">
            {formatPrice(metrics.aov)}
          </p>
        </div>
      </div>

      {/* COD vs Online + Orders by Source/Ref */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#6B7280]">
            Payment Method Split (COD vs Pay Online)
          </h3>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#E5E7EB] flex">
            <div
              className="h-full bg-[#FF9900]"
              style={{ width: `${metrics.codPct}%` }}
            />
            <div
              className="h-full bg-[#00B14F]"
              style={{ width: `${metrics.onlinePct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs font-bold">
            <span className="text-[#D97706]">
              Cash on Delivery: {metrics.codPct}% ({metrics.codCount})
            </span>
            <span className="text-[#00B14F]">
              Pay Online: {metrics.onlinePct}% ({metrics.onlineCount})
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#6B7280]">
            <Share2 className="h-3.5 w-3.5 text-[#00796B]" /> Orders by Source / Ref (?ref=)
          </h3>
          {metrics.sources.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No orders in this period yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {metrics.sources.map((s) => (
                <div
                  key={s.source}
                  className="flex items-center justify-between rounded-xl bg-[#F7F8FA] px-3 py-2"
                >
                  <span className="font-extrabold text-[#111827]">{s.source}</span>
                  <span className="font-bold text-[#00796B]">
                    {s.orders} order{s.orders === 1 ? "" : "s"} • {formatPrice(s.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Products, Top Sellers, Top Pincodes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#6B7280]">
            Top 5 Best-Selling Products
          </h3>
          {metrics.topProducts.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No sales yet.</p>
          ) : (
            metrics.topProducts.map((p, i) => (
              <div
                key={p.title}
                className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] pb-2 text-xs last:border-b-0"
              >
                <span className="truncate font-bold text-[#111827]">
                  {i + 1}. {p.title}
                </span>
                <span className="shrink-0 font-extrabold text-[#00B14F]">
                  {p.qty} sold
                </span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#6B7280]">
            <Store className="h-3.5 w-3.5" /> Top 5 Sellers
          </h3>
          {metrics.topSellers.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No seller orders yet.</p>
          ) : (
            metrics.topSellers.map((s, i) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] pb-2 text-xs last:border-b-0"
              >
                <span className="truncate font-bold text-[#111827]">
                  {i + 1}. {s.name}
                </span>
                <span className="shrink-0 font-extrabold text-[#111827]">
                  {formatPrice(s.revenue)} ({s.orders})
                </span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#6B7280]">
            <MapPin className="h-3.5 w-3.5" /> Top Delivery Pincodes
          </h3>
          {metrics.topPincodes.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No pincodes yet.</p>
          ) : (
            metrics.topPincodes.map((pin) => (
              <div
                key={pin.pincode}
                className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] pb-2 text-xs last:border-b-0"
              >
                <span className="font-bold text-[#111827]">{pin.pincode}</span>
                <span className="font-extrabold text-[#1E88E5]">
                  {pin.orders} order{pin.orders === 1 ? "" : "s"} • {formatPrice(pin.revenue)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
