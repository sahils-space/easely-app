"use client";

import React, { useMemo, useState } from "react";
import { Printer, Search, X } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { Order, OrderStatus } from "@/types/store";

const TABS: Array<"All" | OrderStatus> = [
  "All",
  "Pending",
  "Packed",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Returned",
];

export function OrdersTab() {
  const { orders, updateOrderStatus, bulkUpdateOrderStatus } = useStore();
  const [statusTab, setStatusTab] = useState<"All" | OrderStatus>("All");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerOrder, setDrawerOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusTab !== "All" && o.status !== statusTab) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
      );
    });
  }, [orders, statusTab, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkPack = () => {
    if (selectedIds.length === 0) return;
    bulkUpdateOrderStatus(selectedIds, "Packed");
    setSelectedIds([]);
  };

  return (
    <div className="space-y-4">
      {/* Status Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setStatusTab(t)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              statusTab === t
                ? "bg-[#111827] text-white"
                : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Search & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, or phone..."
            className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] pl-9 pr-3 text-xs font-medium focus:border-[#0C831F] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleBulkPack}
            className="rounded-xl bg-[#0C831F] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            Mark Packed ({selectedIds.length})
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
          >
            <Printer className="h-3.5 w-3.5" /> Print Labels
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
            <tr>
              <th className="p-3">
                <input
                  type="checkbox"
                  checked={
                    filtered.length > 0 && selectedIds.length === filtered.length
                  }
                  onChange={(e) =>
                    setSelectedIds(
                      e.target.checked ? filtered.map((o) => o.id) : []
                    )
                  }
                />
              </th>
              <th className="p-3">Order ID</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Items</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-[#F4F6F8]/60">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(o.id)}
                    onChange={() => toggleSelect(o.id)}
                  />
                </td>
                <td className="p-3 font-extrabold text-[#111827]">{o.id}</td>
                <td className="p-3">
                  <p className="font-bold text-[#111827]">{o.customerName}</p>
                  <p className="text-[#6B7280]">
                    {o.address.town} ({o.address.pincode})
                  </p>
                </td>
                <td className="p-3">{o.items.length} items</td>
                <td className="p-3 font-bold text-[#111827]">
                  {formatPrice(o.total)}
                </td>
                <td className="p-3">
                  {o.paymentMethod} • {o.paymentStatus}
                </td>
                <td className="p-3">
                  <select
                    value={o.status}
                    onChange={(e) =>
                      updateOrderStatus(o.id, e.target.value as OrderStatus)
                    }
                    className="rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 text-xs font-bold"
                  >
                    {TABS.filter((t) => t !== "All").map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => setDrawerOrder(o)}
                    className="font-bold text-[#2874F0] hover:underline"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Right-Side Order Detail Drawer */}
      {drawerOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  {drawerOrder.id}
                </h3>
                <p className="text-xs text-[#6B7280]">
                  {new Date(drawerOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOrder(null)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F4F6F8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-xl bg-[#F4F6F8] p-3">
                <p className="font-bold text-[#111827]">
                  {drawerOrder.customerName} ({drawerOrder.customerPhone})
                </p>
                <p className="mt-0.5 text-[#4B5563]">
                  {drawerOrder.address.houseFlat}, {drawerOrder.address.streetArea},{" "}
                  {drawerOrder.address.town}, {drawerOrder.address.district} —{" "}
                  {drawerOrder.address.pincode}
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-bold text-[#111827]">Items</p>
                {drawerOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="flex justify-between border-b border-[#F4F6F8] pb-2"
                  >
                    <span>
                      {item.title} ({item.variantLabel}) × {item.quantity}
                    </span>
                    <span className="font-bold">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-sm font-extrabold text-[#111827]">
                <span>Total</span>
                <span>{formatPrice(drawerOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
