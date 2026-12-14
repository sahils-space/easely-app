"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Package,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export default function OrdersListPage() {
  const { customer, userOrders } = useStore();

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-24">
      {/* Clean White Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#F3F4F6] bg-white px-4 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link
            href="/"
            aria-label="Back to Home"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827] hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-base font-extrabold text-[#111827] sm:text-lg">
            Orders
          </h1>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-3 px-3 py-4 sm:px-6">
        {!customer.isLoggedIn ? (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-8 text-center shadow-xs space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F7FA] text-[#00796B]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-base font-extrabold text-[#111827]">
              Sign in to view your orders
            </h2>
            <p className="mx-auto max-w-sm text-xs text-[#6B7280]">
              Your orders are kept strictly private to your verified account.
            </p>
            <Link
              href="/account"
              className="inline-flex items-center justify-center rounded-xl bg-[#00B14F] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#009944]"
            >
              Sign In / My Account
            </Link>
          </div>
        ) : userOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-8 text-center shadow-xs space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F9EE] text-[#00B14F]">
              <Package className="h-6 w-6" />
            </div>
            <h2 className="text-base font-extrabold text-[#111827]">
              No orders placed yet
            </h2>
            <p className="text-xs text-[#6B7280]">
              Browse fresh groceries, books &amp; electronics delivered fast.
            </p>
            <Link
              href="/categories"
              className="inline-flex items-center justify-center rounded-xl bg-[#00B14F] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          userOrders.map((order) => {
            const isCancelled = order.status === "Cancelled" || order.status === "Returned";
            const isDelivered = order.status === "Delivered";
            const isOutForDelivery =
              order.status === "Out for Delivery" || order.status === "Shipped";
            const isCodDue =
              order.paymentMethod === "COD" &&
              order.paymentStatus === "Pending" &&
              !isCancelled;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs space-y-3"
              >
                {/* Dual Status Pills + Order ID */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        isCancelled
                          ? "bg-red-50 text-red-600"
                          : isDelivered
                            ? "bg-[#E6F9EE] text-[#00B14F]"
                            : "bg-[#EAF2FF] text-[#1E88E5]"
                      }`}
                    >
                      {order.status}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        order.paymentStatus === "Paid"
                          ? "bg-[#E6F9EE] text-[#00796B]"
                          : isCancelled
                            ? "bg-gray-100 text-gray-500"
                            : "bg-[#FFF3E0] text-[#B45309]"
                      }`}
                    >
                      {isCancelled ? "CANCELLED" : order.paymentStatus}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-[#111827]">
                    #{order.id}
                  </span>
                </div>

                {/* Inline Status / Due-Amount Banner */}
                {isCodDue ? (
                  <div className="rounded-xl bg-[#FCE4EC] px-3 py-2 text-xs font-bold text-[#BE185D]">
                    Due {formatPrice(order.total)} • Keep cash ready at doorstep
                  </div>
                ) : isOutForDelivery ? (
                  <div className="rounded-xl bg-[#EAF2FF] px-3 py-2 text-xs font-bold text-[#1E88E5]">
                    Rider is on the way • {order.etaText}
                  </div>
                ) : null}

                {/* Timestamp, Phone, Payment Mode */}
                <div className="space-y-1 text-xs text-[#6B7280]">
                  <p className="font-semibold text-[#111827]">
                    {order.items
                      .map((i) => `${i.title} (${i.quantity})`)
                      .join(", ")}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(order.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {order.customerPhone}
                    </span>
                    <span className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-bold text-[#111827]">
                      {order.paymentMethod}
                    </span>
                  </div>
                </div>

                {/* Footer: Total + Teal View > */}
                <div className="flex items-center justify-between border-t border-[#F3F4F6] pt-2.5">
                  <p className="text-xs font-extrabold text-[#111827]">
                    Total · INR {formatPrice(order.total)}
                  </p>
                  <Link
                    href={`/orders/${order.id}`}
                    className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#00796B] hover:underline"
                  >
                    View <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
