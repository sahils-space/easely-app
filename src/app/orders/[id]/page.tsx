"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Printer,
  Truck,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { formatDeliveryReasonLabel } from "@/lib/deliveryFee";
import { useStore } from "@/context/StoreContext";
import { ordersService } from "@/services/ordersService";
import { OrderStatus } from "@/types/store";

const STEPS: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
];

export default function OrderTrackingPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isNewlyPlaced = searchParams.get("placed") === "1";
  const { orders, customer, cancelOrder } = useStore();
  const [showConfetti, setShowConfetti] = useState(isNewlyPlaced);
  const [loadingOrder, setLoadingOrder] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoadingOrder(false), 3000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!isNewlyPlaced) return;
    const t = setTimeout(() => setShowConfetti(false), 2200);
    return () => clearTimeout(t);
  }, [isNewlyPlaced]);

  const rawOrder = orders.find((o) => o.id === params.id);
  const order = ordersService.canViewOrder(rawOrder, customer)
    ? rawOrder
    : undefined;

  if (!order && (isNewlyPlaced || loadingOrder)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 space-y-2">
          <p className="text-base font-extrabold text-[#111827]">
            Confirming your order...
          </p>
          <p className="text-xs text-[#6B7280]">
            Order ID: {params.id}
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8">
          <h1 className="text-lg font-extrabold text-[#111827]">Order not found</h1>
          <Link
            href="/orders"
            className="mt-4 inline-block rounded-xl bg-[#0C831F] px-5 py-2 text-xs font-bold text-white"
          >
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 py-5 sm:px-6">
      {isNewlyPlaced && (
        <div className="no-print relative overflow-hidden rounded-2xl border border-[#00B14F]/30 bg-gradient-to-br from-[#E6F9EE] to-white p-5 shadow-sm">
          {showConfetti && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {[
                { left: "10%", color: "#00B14F", delay: "0ms" },
                { left: "24%", color: "#1E88E5", delay: "120ms" },
                { left: "38%", color: "#FF9900", delay: "60ms" },
                { left: "54%", color: "#00796B", delay: "180ms" },
                { left: "70%", color: "#EC4899", delay: "90ms" },
                { left: "86%", color: "#00B14F", delay: "150ms" },
              ].map((c, idx) => (
                <span
                  key={idx}
                  style={{
                    left: c.left,
                    backgroundColor: c.color,
                    animationDelay: c.delay,
                  }}
                  className="animate-confetti absolute top-1 h-2.5 w-2.5 rounded-xs"
                />
              ))}
            </div>
          )}

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="animate-badge-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#00B14F] text-white shadow-md shadow-[#00B14F]/30">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#00796B]">
                  Order Confirmed
                </p>
                <h1 className="text-lg font-black text-[#111827]">
                  Thank you! Order {order.id}
                </h1>
                <p className="mt-0.5 text-xs font-semibold text-[#4B5563]">
                  {order.etaText} • Confirmed → Packed → Dispatched → Delivered
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="#order-timeline"
                className="rounded-xl bg-[#00796B] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#00695C]"
              >
                Track Order
              </a>
              <Link
                href="/"
                className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-extrabold text-[#111827] hover:bg-[#F7F8FA]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tracking Timeline */}
      <div id="order-timeline" className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
          <div>
            <p className="text-xs font-bold text-[#6B7280]">ORDER ID</p>
            <h2 className="text-lg font-extrabold text-[#111827]">{order.id}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#0C831F]">
              {order.status}
            </span>
            {["Pending", "Confirmed", "Packed", "Ready to Ship"].includes(
              order.status
            ) && (
              <button
                type="button"
                onClick={() => cancelOrder(order.id)}
                className="no-print rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                Cancel Order
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#F4F6F8]"
            >
              <Printer className="h-3.5 w-3.5" /> Print Invoice
            </button>
          </div>
        </div>

        {(order.courierName || order.trackingId) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E88E5]/20 bg-[#EAF2FF] px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#1E88E5]">
              <Truck className="h-4 w-4" />
              Dispatched via {order.courierName || "Courier"} • Tracking ID:{" "}
              <span className="font-mono">{order.trackingId}</span>
            </span>
            {order.trackingUrl && (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="font-extrabold text-[#00796B] hover:underline"
              >
                Track Shipment →
              </a>
            )}
          </div>
        )}

        {/* Stepper */}
        {order.status !== "Cancelled" && order.status !== "Returned" && (
          <div className="mt-5 grid grid-cols-4 gap-2">
            {STEPS.map((st, idx) => {
              const reached = currentIdx >= idx;
              const Icon =
                idx === 0
                  ? Clock
                  : idx === 1
                    ? Package
                    : idx === 2
                      ? Truck
                      : CheckCircle2;
              return (
                <div key={st} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      reached
                        ? "bg-[#0C831F] text-white"
                        : "bg-[#F4F6F8] text-[#6B7280]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p
                    className={`mt-1.5 text-[11px] font-bold ${
                      reached ? "text-[#111827]" : "text-[#6B7280]"
                    }`}
                  >
                    {st === "Pending" ? "Order Placed" : st}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Activity Log */}
        <div className="mt-5 space-y-2 border-t border-[#E5E7EB] pt-4">
          {order.timeline.map((step, i) => (
            <div key={i} className="flex items-start justify-between text-xs">
              <div>
                <span className="font-bold text-[#111827]">{step.status}: </span>
                <span className="text-[#4B5563]">{step.note}</span>
              </div>
              <span className="text-[#6B7280]">
                {new Date(step.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Printable Tax Invoice */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div>
            <p className="text-base font-extrabold text-[#111827]">
              {appConfig.appName} — Tax Invoice
            </p>
            <p className="text-xs text-[#6B7280]">{appConfig.companyLegalName}</p>
            <p className="text-[11px] text-[#6B7280]">
              {appConfig.companyAddress} • GSTIN: {appConfig.gstNumber}
            </p>
          </div>
          <div className="text-right text-xs text-[#6B7280]">
            <p>Date: {new Date(order.createdAt).toLocaleDateString()}</p>
            <p>
              Payment: {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-[#4B5563]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0C831F]" />
          <div>
            <p className="font-bold text-[#111827]">
              Deliver To: {order.address.fullName} ({order.address.phone})
            </p>
            <p>
              {order.address.houseFlat}, {order.address.streetArea},{" "}
              {order.address.town}, {order.address.district} —{" "}
              {order.address.pincode}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6F8] text-[#6B7280]">
              <tr>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5">Variant</th>
                <th className="px-3 py-2.5 text-center">Qty</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {order.items.map((item) => (
                <tr key={`${item.productId}-${item.variantId}`}>
                  <td className="px-3 py-2.5 font-semibold text-[#111827]">
                    {item.title}
                  </td>
                  <td className="px-3 py-2.5 text-[#6B7280]">
                    {item.variantLabel}
                  </td>
                  <td className="px-3 py-2.5 text-center">{item.quantity}</td>
                  <td className="px-3 py-2.5 text-right font-bold">
                    {formatPrice(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto max-w-xs space-y-1 text-xs">
          <div className="flex justify-between text-[#6B7280]">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.couponDiscount > 0 && (
            <div className="flex justify-between text-[#0C831F]">
              <span>Coupon ({order.couponCode})</span>
              <span>−{formatPrice(order.couponDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#6B7280]">
            <span>Delivery Fee</span>
            <span className={order.deliveryFee === 0 ? "font-bold text-[#00B14F]" : ""}>
              {order.deliveryFee === 0
                ? order.deliveryReason
                  ? formatDeliveryReasonLabel(order.deliveryReason)
                  : "FREE"
                : formatPrice(order.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-sm font-extrabold text-[#111827]">
            <span>Total Paid / Due</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
