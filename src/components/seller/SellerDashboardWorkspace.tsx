"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Edit3,
  HelpCircle,
  IndianRupee,
  Megaphone,
  Package,
  Plus,
  Printer,
  Search,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import {
  ComplaintStatus,
  Order,
  OrderComplaint,
  OrderStatus,
  Product,
  Seller,
} from "@/types/store";
import { AdvancedProductUploader } from "@/components/seller/AdvancedProductUploader";
import { BulkCatalogUpload } from "@/components/seller/BulkCatalogUpload";
import { SellerSettingsTab } from "@/components/seller/SellerSettingsTab";
import { SellerCouponsTab } from "@/components/seller/SellerCouponsTab";
import { SellerVideosTab } from "@/components/seller/SellerVideosTab";
import { SellerQnaTab } from "@/components/seller/SellerQnaTab";
import { SellerBoostTab } from "@/components/seller/SellerBoostTab";

type SellerTab =
  | "overview"
  | "products"
  | "add-product"
  | "upload"
  | "videos"
  | "qna"
  | "boost"
  | "orders"
  | "payouts"
  | "coupons"
  | "settings";

type SellerOrderFilter =
  | "All"
  | "Pending"
  | "Confirmed"
  | "Packed"
  | "Ready to Ship"
  | "Dispatched"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export function SellerDashboardWorkspace({ seller }: { seller: Seller }) {
  const {
    products,
    orders,
    payoutLedger,
    getEffectiveCommissionPct,
    upsertProduct,
    deleteProduct,
    updateOrderStatus,
    notifyCounts,
  } = useStore();

  const [activeTab, setActiveTab] = useState<SellerTab>("overview");
  const [orderFilter, setOrderFilter] = useState<SellerOrderFilter>("All");
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<
    "all" | "low_stock" | "out_of_stock"
  >("all");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkStockValue, setBulkStockValue] = useState("20");
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [courierDraft, setCourierDraft] = useState("");
  const [trackingIdDraft, setTrackingIdDraft] = useState("");
  const [trackingUrlDraft, setTrackingUrlDraft] = useState("");
  const [trackingSaved, setTrackingSaved] = useState(false);
  const [sellerComplaints, setSellerComplaints] = useState<OrderComplaint[]>([]);
  const [complaintReplies, setComplaintReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`/api/complaints?sellerId=${encodeURIComponent(seller.id)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; complaints?: OrderComplaint[] }) => {
        if (d.ok && Array.isArray(d.complaints)) {
          setSellerComplaints(d.complaints);
        }
      })
      .catch(() => undefined);
  }, [seller.id]);

  const handleUpdateSellerComplaint = async (
    id: string,
    status: ComplaintStatus
  ) => {
    const reply = complaintReplies[id];
    const res = await fetch("/api/complaints", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, ...(reply !== undefined ? { reply } : {}) }),
    }).catch(() => null);
    if (res?.ok) {
      const d = (await res.json()) as { complaint?: OrderComplaint };
      if (d.complaint) {
        setSellerComplaints((prev) =>
          prev.map((c) => (c.id === id ? d.complaint! : c))
        );
      }
    }
  };
  const [sellerToast, setSellerToast] = useState<string | null>(null);

  const myProducts = useMemo(
    () => products.filter((p) => p.sellerId === seller.id),
    [products, seller.id]
  );

  const myOrders = useMemo(
    () =>
      orders.filter((o) => o.items.some((i) => i.sellerId === seller.id)),
    [orders, seller.id]
  );

  const filteredOrders = useMemo(
    () =>
      myOrders.filter((o) =>
        orderFilter === "All" ? true : o.status === orderFilter
      ),
    [myOrders, orderFilter]
  );

  const myPayouts = useMemo(
    () => payoutLedger.filter((p) => p.sellerId === seller.id),
    [payoutLedger, seller.id]
  );

  const grossSales = myPayouts.reduce((acc, p) => acc + p.grossAmount, 0);
  const commissionDeducted = myPayouts.reduce(
    (acc, p) => acc + p.platformCommission,
    0
  );
  const netEarnings = myPayouts.reduce((acc, p) => acc + p.netSellerPayout, 0);
  const pendingOrdersCount = myOrders.filter(
    (o) => o.status === "Pending" || o.status === "Packed"
  ).length;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayOrdersCount = myOrders.filter((o) =>
    o.createdAt.startsWith(todayPrefix)
  ).length;
  const activeListingsCount = myProducts.filter((p) => p.isActive).length;
  const lowStockCount = myProducts.filter(
    (p) => (p.variants[0]?.stock ?? 0) > 0 && (p.variants[0]?.stock ?? 0) <= 5
  ).length;
  const outOfStockCount = myProducts.filter(
    (p) => (p.variants[0]?.stock ?? 0) === 0
  ).length;

  const profileChecks = [
    Boolean(seller.logoUrl),
    Boolean(seller.bannerUrl),
    Boolean(seller.bio),
    Boolean(seller.pickupAddress),
    Boolean(seller.upiId || seller.bankAccount),
  ];
  const profileCompletionPct = Math.round(
    (profileChecks.filter(Boolean).length / profileChecks.length) * 100
  );

  const filteredInventory = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    return myProducts.filter((p) => {
      const stock = p.variants[0]?.stock ?? 0;
      if (stockFilter === "low_stock" && !(stock > 0 && stock < 5)) return false;
      if (stockFilter === "out_of_stock" && stock !== 0) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku?.toLowerCase().includes(q))
      );
    });
  }, [myProducts, inventoryQuery, stockFilter]);

  const toggleSelectProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllInventory = () => {
    const visibleIds = filteredInventory.map((p) => p.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedProductIds.includes(id));
    setSelectedProductIds(allSelected ? [] : visibleIds);
  };

  const applyBulkProductUpdate = (
    updater: (p: Product) => Product,
    msg: string
  ) => {
    for (const id of selectedProductIds) {
      const prod = myProducts.find((x) => x.id === id);
      if (prod) upsertProduct(updater(prod));
    }
    setBulkMessage(msg);
    setTimeout(() => setBulkMessage(null), 2500);
  };

  const buildWhatsAppOrderUrl = (o: Order, itemCount: number) => {
    const digits = String(o.customerPhone ?? "")
      .replace(/\D/g, "")
      .replace(/^0+/, "");
    const phone10 = digits.length >= 10 ? digits.slice(-10) : digits;
    const trackingLine = o.trackingId
      ? `\nCourier: ${o.courierName || "Partner"} | Tracking: ${o.trackingId}${o.trackingUrl ? ` (${o.trackingUrl})` : ""}`
      : "";
    const text = `Hello ${o.customerName}, update from ${seller.storeName}!\nOrder ID: ${o.id}\nStatus: ${o.status}\nItems: ${itemCount} | Total: ${formatPrice(o.total)} (${o.paymentMethod})${trackingLine}\nThank you for shopping on Easely!`;
    return `https://wa.me/91${phone10}?text=${encodeURIComponent(text)}`;
  };

  const activeCommissionPct =
    seller.customCommissionPct !== undefined && seller.customCommissionPct !== null
      ? seller.customCommissionPct
      : appConfig.defaultCommissionPercent;

  const selectedOrder = useMemo(
    () => myOrders.find((o) => o.id === selectedOrderId) ?? null,
    [myOrders, selectedOrderId]
  );

  const handleInlineUpdateProduct = (
    p: Product,
    patch: { price?: number; mrp?: number; stock?: number; isActive?: boolean }
  ) => {
    const nextVariants = [...p.variants];
    if (nextVariants[0]) {
      nextVariants[0] = {
        ...nextVariants[0],
        price:
          patch.price !== undefined
            ? Math.max(1, patch.price)
            : nextVariants[0].price,
        mrp:
          patch.mrp !== undefined ? Math.max(1, patch.mrp) : nextVariants[0].mrp,
        stock:
          patch.stock !== undefined
            ? Math.max(0, patch.stock)
            : nextVariants[0].stock,
      };
    }
    upsertProduct({
      ...p,
      variants: nextVariants,
      isActive: patch.isActive !== undefined ? patch.isActive : p.isActive,
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Enterprise Dark/Slate Left Sidebar */}
        <aside className="lg:col-span-3">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-[#0F172A] p-2.5 text-white lg:sticky lg:top-20 lg:flex-col lg:p-3">
            {(
              [
                { id: "overview", label: "Dashboard Overview", icon: IndianRupee },
                {
                  id: "products",
                  label: `Inventory (${myProducts.length})`,
                  icon: Box,
                },
                {
                  id: "add-product",
                  label: "Add / Upload Product",
                  icon: Sparkles,
                },
                { id: "upload", label: "Bulk CSV / Batch", icon: UploadCloud },
                { id: "videos", label: "Video Ads / Reels", icon: Video },
                { id: "qna", label: "Product Q&A", icon: HelpCircle },
                { id: "boost", label: "Promote / Boost", icon: Megaphone },
                { id: "orders", label: `Orders (${myOrders.length})`, icon: Package },
                {
                  id: "payouts",
                  label: "Payouts & Performance",
                  icon: Wallet,
                },
                { id: "coupons", label: "Coupons & Offers", icon: Tag },
                { id: "settings", label: "Customize My Shop", icon: Settings },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (t.id !== "add-product") setEditingProduct(null);
                    setActiveTab(t.id);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "bg-[#0C831F] text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="space-y-5 lg:col-span-9">
          {sellerToast && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-[#0C831F]">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {sellerToast}
              </span>
              <button
                type="button"
                onClick={() => setSellerToast(null)}
                className="text-[#0C831F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Today's Orders",
                    val: String(todayOrdersCount),
                    sub: "New orders today",
                  },
                  {
                    label: "Pending Dispatch",
                    val: String(pendingOrdersCount),
                    sub: "Needs packing/shipping",
                  },
                  {
                    label: "Gross Sales",
                    val: formatPrice(grossSales),
                    sub: `${myOrders.length} total orders`,
                  },
                  {
                    label: "Net Earnings",
                    val: formatPrice(netEarnings),
                    sub: `After ${activeCommissionPct}% + ${formatPrice(appConfig.shippingFeePerOrder)}`,
                  },
                  {
                    label: "Active Listings",
                    val: `${activeListingsCount}/${myProducts.length}`,
                    sub: seller.isPaused ? "Store Paused" : "Live on storefront",
                  },
                  {
                    label: "Low Stock Alerts",
                    val: String(lowStockCount + outOfStockCount),
                    sub: `${outOfStockCount} out of stock`,
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-4"
                  >
                    <p className="text-xs font-bold text-[#6B7280]">{k.label}</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">
                      {k.val}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">{k.sub}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5">
                <h2 className="text-sm font-extrabold text-[#111827]">
                  Seller Action Checklist
                </h2>
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3.5 text-left hover:bg-[#F9FAFB]"
                  >
                    <div>
                      <p className="font-bold text-[#6B7280]">Orders to Pack</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#111827]">
                        {pendingOrdersCount}
                      </p>
                    </div>
                    <Package className="h-5 w-5 text-[#2874F0]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("products")}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3.5 text-left hover:bg-[#F9FAFB]"
                  >
                    <div>
                      <p className="font-bold text-[#6B7280]">
                        Out-of-Stock Items
                      </p>
                      <p className="mt-0.5 text-base font-extrabold text-[#111827]">
                        {outOfStockCount}
                      </p>
                    </div>
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("settings")}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3.5 text-left hover:bg-[#F9FAFB]"
                  >
                    <div>
                      <p className="font-bold text-[#6B7280]">Store Profile</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#0C831F]">
                        {profileCompletionPct}% Complete
                      </p>
                    </div>
                    <Settings className="h-5 w-5 text-[#0C831F]" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#111827]">
                    Inventory &amp; Bulk Price Manager ({myProducts.length})
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Edit stock, MRP, Selling Price, or pause listings inline.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      type="text"
                      placeholder="Search SKU or title..."
                      value={inventoryQuery}
                      onChange={(e) => setInventoryQuery(e.target.value)}
                      className="h-9 rounded-xl border border-[#E5E7EB] pl-8 pr-3 text-xs font-medium"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setActiveTab("add-product");
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096A19]"
                  >
                    <Plus className="h-4 w-4" /> Add Product
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: `All (${myProducts.length})` },
                    {
                      id: "low_stock",
                      label: `Low Stock (${myProducts.filter((p) => (p.variants[0]?.stock ?? 0) > 0 && (p.variants[0]?.stock ?? 0) < 5).length})`,
                    },
                    {
                      id: "out_of_stock",
                      label: `Out of Stock (${myProducts.filter((p) => (p.variants[0]?.stock ?? 0) === 0).length})`,
                    },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStockFilter(pill.id)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                      stockFilter === pill.id
                        ? "bg-[#111827] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
                {bulkMessage && (
                  <span className="ml-auto rounded-lg bg-[#E6F9EE] px-2.5 py-1 text-xs font-bold text-[#00796B]">
                    {bulkMessage}
                  </span>
                )}
              </div>

              {selectedProductIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#00B14F]/30 bg-[#E6F9EE] p-3 text-xs">
                  <span className="font-extrabold text-[#00796B]">
                    {selectedProductIds.length} selected
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        applyBulkProductUpdate(
                          (p) => ({ ...p, deliveryType: "free" }),
                          "Updated selected items to Free Delivery"
                        )
                      }
                      className="rounded-lg bg-[#00796B] px-2.5 py-1 font-bold text-white"
                    >
                      Set Free Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyBulkProductUpdate(
                          (p) => ({ ...p, deliveryType: "standard" }),
                          "Updated selected items to Standard Delivery (₹80)"
                        )
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 font-bold text-[#111827]"
                    >
                      Set Standard (₹80)
                    </button>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={bulkStockValue}
                        onChange={(e) => setBulkStockValue(e.target.value)}
                        className="h-7 w-14 rounded-lg border border-[#E5E7EB] bg-white px-2 font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextStock = Math.max(0, Number(bulkStockValue) || 0);
                          applyBulkProductUpdate(
                            (p) => ({
                              ...p,
                              variants: p.variants.map((v) => ({
                                ...v,
                                stock: nextStock,
                              })),
                            }),
                            `Updated stock to ${nextStock} for selected items`
                          );
                        }}
                        className="rounded-lg bg-[#111827] px-2.5 py-1 font-bold text-white"
                      >
                        Set Stock
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        applyBulkProductUpdate(
                          (p) => ({ ...p, isActive: true }),
                          "Activated selected items"
                        )
                      }
                      className="rounded-lg bg-[#0C831F] px-2.5 py-1 font-bold text-white"
                    >
                      Set Active
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyBulkProductUpdate(
                          (p) => ({ ...p, isActive: false }),
                          "Hidden selected items"
                        )
                      }
                      className="rounded-lg bg-slate-600 px-2.5 py-1 font-bold text-white"
                    >
                      Set Hidden
                    </button>
                  </div>
                </div>
              )}

              {filteredInventory.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
                  No products in your catalog yet. Click{" "}
                  <strong>Add Product</strong> to publish your first item.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                      <tr>
                        <th className="p-3 w-8">
                          <input
                            type="checkbox"
                            aria-label="Select all products"
                            checked={
                              filteredInventory.length > 0 &&
                              filteredInventory.every((p) =>
                                selectedProductIds.includes(p.id)
                              )
                            }
                            onChange={toggleSelectAllInventory}
                            className="h-4 w-4 accent-[#0C831F]"
                          />
                        </th>
                        <th className="p-3">Product</th>
                        <th className="p-3">MRP (₹)</th>
                        <th className="p-3">Selling (₹)</th>
                        <th className="p-3">Net Payout</th>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {filteredInventory.map((p) => {
                        const v = p.variants[0];
                        const pct = getEffectiveCommissionPct(
                          seller.id,
                          p.categorySlug
                        );
                        const fee = Math.round(((v?.price ?? 0) * pct) / 100);
                        const net =
                          (v?.price ?? 0) - fee - appConfig.shippingFeePerOrder;
                        const stockCount = v?.stock ?? 0;
                        const waitingCount = notifyCounts[p.id] ?? 0;
                        return (
                          <tr key={p.id}>
                            <td className="p-3">
                              <input
                                type="checkbox"
                                aria-label={`Select ${p.title}`}
                                checked={selectedProductIds.includes(p.id)}
                                onChange={() => toggleSelectProduct(p.id)}
                                className="h-4 w-4 accent-[#0C831F]"
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                {p.images[0] && (
                                  <img
                                    src={p.images[0]}
                                    alt={p.title}
                                    className="h-10 w-10 rounded-lg border border-[#E5E7EB] object-contain p-0.5"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="max-w-[180px] truncate font-bold text-[#111827]">
                                    {p.title}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B7280]">
                                    <span>
                                      {v?.label} • {p.variants.length} var
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        upsertProduct({
                                          ...p,
                                          deliveryType:
                                            p.deliveryType === "free"
                                              ? "standard"
                                              : "free",
                                        })
                                      }
                                      title="Click to toggle Free Delivery vs Standard ₹80"
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold transition ${
                                        p.deliveryType === "free"
                                          ? "bg-[#E6F9EE] text-[#0C831F] hover:bg-emerald-100"
                                          : "bg-[#F3F4F6] text-[#4B5563] hover:bg-gray-200"
                                      }`}
                                    >
                                      {p.deliveryType === "free"
                                        ? "Free Delivery"
                                        : "Standard ₹80"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                min={1}
                                value={v?.mrp ?? 0}
                                onChange={(e) =>
                                  handleInlineUpdateProduct(p, {
                                    mrp: Number(e.target.value) || 0,
                                  })
                                }
                                className="h-8 w-20 rounded-lg border border-[#E5E7EB] px-2 font-semibold"
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                min={1}
                                value={v?.price ?? 0}
                                onChange={(e) =>
                                  handleInlineUpdateProduct(p, {
                                    price: Number(e.target.value) || 0,
                                  })
                                }
                                className="h-8 w-20 rounded-lg border border-[#0C831F] px-2 font-extrabold text-[#0C831F]"
                              />
                            </td>
                            <td
                              className={`p-3 font-extrabold ${
                                net > 0 ? "text-[#0C831F]" : "text-red-600"
                              }`}
                            >
                              {formatPrice(net)}
                            </td>
                            <td className="p-3">
                              <div className="space-y-1">
                                <input
                                  type="number"
                                  min={0}
                                  value={v?.stock ?? 0}
                                  onChange={(e) =>
                                    handleInlineUpdateProduct(p, {
                                      stock: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="h-8 w-16 rounded-lg border border-[#E5E7EB] px-2 font-bold"
                                />
                                {stockCount === 0 ? (
                                  <div className="flex flex-col gap-0.5">
                                    <span className="inline-block w-fit rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-extrabold text-red-600">
                                      Out of Stock
                                    </span>
                                    {waitingCount > 0 && (
                                      <span className="text-[10px] font-bold text-[#2874F0]">
                                        {waitingCount} shopper{waitingCount === 1 ? "" : "s"} waiting
                                      </span>
                                    )}
                                  </div>
                                ) : stockCount < 5 ? (
                                  <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
                                    Low Stock ({stockCount} left)
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() =>
                                  handleInlineUpdateProduct(p, {
                                    isActive: !p.isActive,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                  p.isActive
                                    ? "bg-[#ECFDF5] text-[#0C831F]"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {p.isActive ? "Active" : "Draft/Paused"}
                              </button>
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setActiveTab("add-product");
                                  }}
                                  className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#2874F0]"
                                  title="Edit full product & variants"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProduct(p.id)}
                                  className="rounded-lg border border-[#E5E7EB] p-1.5 text-red-600"
                                  title="Delete product"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "add-product" && (
            <AdvancedProductUploader
              key={editingProduct?.id ?? "new-product"}
              seller={seller}
              initialProduct={editingProduct}
              onSaved={(msg) => {
                setEditingProduct(null);
                setSellerToast(msg);
                setActiveTab("products");
              }}
              onCancel={() => {
                setEditingProduct(null);
                setActiveTab("products");
              }}
            />
          )}

          {activeTab === "upload" && (
            <BulkCatalogUpload
              seller={seller}
              onPublished={(count) => {
                setSellerToast(`Published ${count} product(s) to catalog!`);
                setActiveTab("products");
              }}
            />
          )}

          {activeTab === "orders" && (
            <div className="space-y-4">
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    "All",
                    "Pending",
                    "Packed",
                    "Ready to Ship",
                    "Shipped",
                    "Delivered",
                    "Cancelled",
                    "Returned",
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      orderFilter === st
                        ? "bg-[#2874F0] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#6B7280]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
                    No orders in this status.
                  </div>
                ) : (
                  filteredOrders.map((o) => {
                    const sellerItems = o.items.filter(
                      (i) => i.sellerId === seller.id
                    );
                    return (
                      <div
                        key={o.id}
                        className="space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6F8] pb-2">
                          <div>
                            <span className="font-extrabold text-[#111827]">
                              {o.id}
                            </span>
                            <span className="ml-2 text-[#6B7280]">
                              {o.customerName} • {o.address.town} (
                              {o.address.pincode})
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={o.status}
                              onChange={(e) =>
                                updateOrderStatus(
                                  o.id,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="rounded-lg border border-[#E5E7EB] px-2.5 py-1 font-bold"
                            >
                              {[
                                "Pending",
                                "Confirmed",
                                "Packed",
                                "Ready to Ship",
                                "Dispatched",
                                "Out for Delivery",
                                "Delivered",
                                "Cancelled",
                                "Returned",
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <a
                              href={buildWhatsAppOrderUrl(o, sellerItems.length)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#00B14F] px-2.5 py-1 font-bold text-white hover:bg-[#009944]"
                            >
                              Send on WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => setSelectedOrderId(o.id)}
                              className="rounded-lg bg-[#111827] px-2.5 py-1 font-bold text-white"
                            >
                              Details &amp; Slip
                            </button>
                          </div>
                        </div>

                        {sellerItems.map((i) => (
                          <div
                            key={`${i.productId}-${i.variantId}`}
                            className="flex justify-between"
                          >
                            <span>
                              {i.title} ({i.variantLabel}) × {i.quantity}
                            </span>
                            <span className="font-bold">
                              {formatPrice(i.price * i.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === "payouts" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                  <p className="font-bold text-[#6B7280]">Seller Rating</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#111827]">
                    {seller.rating.toFixed(1)} ★
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Customer satisfaction
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                  <p className="font-bold text-[#6B7280]">Fulfillment Rate</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0C831F]">
                    {seller.fulfillmentRate}%
                  </p>
                  <p className="text-[11px] text-[#6B7280]">On-time dispatch</p>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                  <p className="font-bold text-[#6B7280]">
                    Total Commission Deducted
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#2874F0]">
                    {formatPrice(commissionDeducted)}
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    {seller.customCommissionPct !== undefined &&
                    seller.customCommissionPct !== null
                      ? `Custom ${activeCommissionPct}% platform rate`
                      : `Flat ${activeCommissionPct}% platform rate`}
                  </p>
                </div>
              </div>

              {seller.warnings.length > 0 && (
                <div className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-extrabold text-amber-900">
                    <AlertTriangle className="h-4 w-4" /> Admin Warnings &amp;
                    Reports
                  </p>
                  {seller.warnings.map((w, i) => (
                    <p key={i} className="text-amber-800">
                      • {w}
                    </p>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Gross</th>
                      <th className="p-3">Commission</th>
                      <th className="p-3">Shipping</th>
                      <th className="p-3">Your Net Payout</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {myPayouts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-6 text-center text-[#6B7280]"
                        >
                          No settlements recorded yet.
                        </td>
                      </tr>
                    ) : (
                      myPayouts.map((p) => (
                        <tr key={p.id}>
                          <td className="p-3 font-extrabold text-[#111827]">
                            {p.orderId}
                          </td>
                          <td className="p-3">{formatPrice(p.grossAmount)}</td>
                          <td className="p-3 text-[#2874F0]">
                            −{formatPrice(p.platformCommission)} (
                            {p.commissionPct}%)
                          </td>
                          <td className="p-3 text-[#6B7280]">
                            −{formatPrice(p.deliveryFee)}
                          </td>
                          <td className="p-3 font-extrabold text-[#0C831F]">
                            {formatPrice(p.netSellerPayout)}
                          </td>
                          <td className="p-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-bold ${
                                p.status === "Settled"
                                  ? "bg-[#ECFDF5] text-[#0C831F]"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {p.status}
                            </span>
                            {p.status === "Settled" && p.transactionRef && (
                              <p className="mt-1 text-[10px] font-semibold text-[#6B7280]">
                                UTR: {p.transactionRef}
                                {p.settledAt ? ` • ${p.settledAt}` : ""}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Seller Order Complaints */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3 text-xs">
                <h3 className="text-sm font-extrabold text-[#111827]">
                  Customer Order Complaints ({sellerComplaints.length})
                </h3>
                {sellerComplaints.length === 0 ? (
                  <p className="text-[#6B7280]">No customer complaints for your store.</p>
                ) : (
                  <div className="space-y-2.5">
                    {sellerComplaints.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[#E5E7EB] p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-[#111827]">
                            {c.id} • Order {c.orderId} ({c.issueType})
                          </span>
                          <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 font-bold text-[#1E88E5]">
                            {c.status}
                          </span>
                        </div>
                        <p className="text-[#4B5563]">
                          {c.customerName}: &ldquo;{c.message}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            placeholder="Write reply to customer..."
                            value={complaintReplies[c.id] ?? c.reply ?? ""}
                            onChange={(e) =>
                              setComplaintReplies((prev) => ({
                                ...prev,
                                [c.id]: e.target.value,
                              }))
                            }
                            className="h-8 flex-1 rounded-lg border border-[#E5E7EB] px-2.5"
                          />
                          {(["In Review", "Resolved"] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => void handleUpdateSellerComplaint(c.id, st)}
                              className="h-8 rounded-lg bg-[#111827] px-2.5 font-bold text-white hover:bg-[#1F2937]"
                            >
                              Mark {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "videos" && (
            <SellerVideosTab seller={seller} myProducts={myProducts} />
          )}
          {activeTab === "qna" && <SellerQnaTab seller={seller} />}
          {activeTab === "boost" && (
            <SellerBoostTab seller={seller} myProducts={myProducts} />
          )}
          {activeTab === "coupons" && <SellerCouponsTab seller={seller} />}
          {activeTab === "settings" && <SellerSettingsTab seller={seller} />}
        </div>
      </div>

      {/* Slide-Over Order Fulfillment & Printable Slip Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Order Details"
        >
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <div className="flex items-center gap-2.5">
                  {seller.logoUrl && (
                    <img
                      src={seller.logoUrl}
                      alt={seller.storeName}
                      className="h-9 w-9 rounded-lg border border-[#E5E7EB] object-cover"
                    />
                  )}
                  <div>
                    <p className="text-[11px] font-bold text-[#6B7280]">
                      {seller.storeName} • PACKING SLIP
                    </p>
                    <h3 className="text-base font-extrabold text-[#111827]">
                      {selectedOrder.id}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1E88E5]">
                    {selectedOrder.paymentMethod === "COD" ? "COD" : "PREPAID"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="no-print rounded-lg p-1 text-[#6B7280] hover:bg-[#F4F6F8]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                <p className="font-extrabold text-[#111827]">
                  Deliver To: {selectedOrder.customerName}
                </p>
                <p className="text-[#4B5563]">
                  {selectedOrder.address.houseFlat},{" "}
                  {selectedOrder.address.streetArea},{" "}
                  {selectedOrder.address.town}, {selectedOrder.address.district}{" "}
                  — {selectedOrder.address.pincode}
                </p>
                <p className="font-bold text-[#111827]">
                  Phone: {selectedOrder.customerPhone}
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-extrabold text-[#111827]">
                  Your Items in Order
                </p>
                {selectedOrder.items
                  .filter((i) => i.sellerId === seller.id)
                  .map((i) => (
                    <div
                      key={`${i.productId}-${i.variantId}`}
                      className="flex justify-between rounded-xl border border-[#E5E7EB] p-2.5"
                    >
                      <span>
                        {i.title} ({i.variantLabel}) × {i.quantity}
                      </span>
                      <span className="font-extrabold">
                        {formatPrice(i.price * i.quantity)}
                      </span>
                    </div>
                  ))}
                <div className="mt-2 flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs">
                  <span className="font-semibold text-[#6B7280]">
                    Delivery ({selectedOrder.deliveryReason === "pincode_193121" ? "Pincode 193121" : selectedOrder.deliveryReason === "product_free" ? "Free Item" : selectedOrder.deliveryReason === "above_1299" ? "Above ₹1,299" : "Standard"})
                  </span>
                  <span className="font-extrabold text-[#111827]">
                    {selectedOrder.deliveryFee === 0
                      ? "FREE (₹0)"
                      : formatPrice(selectedOrder.deliveryFee)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-extrabold text-[#111827]">
                  Update Fulfillment Status
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) =>
                    updateOrderStatus(
                      selectedOrder.id,
                      e.target.value as OrderStatus
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
                >
                  {[
                    "Pending",
                    "Confirmed",
                    "Packed",
                    "Ready to Ship",
                    "Dispatched",
                    "Out for Delivery",
                    "Delivered",
                    "Cancelled",
                    "Returned",
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Courier & Tracking Editor */}
              <div className="no-print rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-[#111827]">
                    Courier &amp; Tracking Details
                  </p>
                  {trackingSaved && (
                    <span className="font-bold text-[#00B14F]">Saved ✓</span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Courier Name (e.g. Delhivery, India Post)"
                  value={courierDraft || selectedOrder.courierName || ""}
                  onChange={(e) => setCourierDraft(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5"
                />
                <input
                  type="text"
                  placeholder="Tracking ID / AWB Number"
                  value={trackingIdDraft || selectedOrder.trackingId || ""}
                  onChange={(e) => setTrackingIdDraft(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-mono"
                />
                <input
                  type="url"
                  placeholder="Tracking URL (optional)"
                  value={trackingUrlDraft || selectedOrder.trackingUrl || ""}
                  onChange={(e) => setTrackingUrlDraft(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextCourier =
                      (courierDraft || selectedOrder.courierName || "").trim();
                    const nextId =
                      (trackingIdDraft || selectedOrder.trackingId || "").trim();
                    const nextUrl =
                      (trackingUrlDraft || selectedOrder.trackingUrl || "").trim();
                    updateOrderStatus(
                      selectedOrder.id,
                      selectedOrder.status === "Pending" ||
                        selectedOrder.status === "Confirmed" ||
                        selectedOrder.status === "Packed" ||
                        selectedOrder.status === "Ready to Ship"
                        ? "Dispatched"
                        : selectedOrder.status,
                      `Dispatched via ${nextCourier || "Courier"} (${nextId})`,
                      {
                        courierName: nextCourier || undefined,
                        trackingId: nextId || undefined,
                        trackingUrl: nextUrl || undefined,
                      }
                    );
                    setTrackingSaved(true);
                    setTimeout(() => setTrackingSaved(false), 2500);
                  }}
                  className="h-9 w-full rounded-lg bg-[#00796B] font-extrabold text-white hover:bg-[#00695C]"
                >
                  Save Tracking &amp; Mark Dispatched
                </button>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] p-3 space-y-1">
                {selectedOrder.couponDiscount > 0 && (
                  <div className="flex justify-between text-[#00B14F]">
                    <span>Coupon ({selectedOrder.couponCode})</span>
                    <span className="font-bold">
                      −{formatPrice(selectedOrder.couponDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-[#111827]">
                  <span>Final Total</span>
                  <span>{formatPrice(selectedOrder.total)}</span>
                </div>
              </div>

              {(seller.gstin || seller.invoiceThankYouNote) && (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-[11px] space-y-1">
                  {seller.gstin && (
                    <p className="font-bold text-[#374151]">
                      GSTIN: {seller.gstin}
                    </p>
                  )}
                  {seller.invoiceThankYouNote && (
                    <p className="italic text-[#111827]">
                      &ldquo;{seller.invoiceThankYouNote}&rdquo;
                    </p>
                  )}
                </div>
              )}
              <p className="pt-2 text-center text-[10px] font-semibold text-[#6B7280]">
                {appConfig.appName} — {appConfig.tagline}
              </p>
            </div>

            <div className="no-print flex gap-2 border-t border-[#E5E7EB] pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2874F0] text-xs font-extrabold text-white"
              >
                <Printer className="h-4 w-4" /> Print Packing Slip
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="h-10 rounded-xl border border-[#E5E7EB] px-4 text-xs font-bold text-[#6B7280]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
