"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Gift,
  Heart,
  HelpCircle,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Package,
  RotateCcw,
  Share2,
  Store,
  User,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import { EmailOtpGoogleAuth } from "@/components/auth/EmailOtpGoogleAuth";

export default function AccountPage() {
  const {
    customer,
    userOrders,
    products,
    loginCustomer,
    logoutCustomer,
    addToCart,
    setCartOpen,
  } = useStore();

  const [section, setSection] = useState<
    "overview" | "orders" | "addresses" | "wishlist" | "faqs"
  >("overview");
  const [sharedCopied, setSharedCopied] = useState(false);

  const wishlistProducts = products.filter((p) =>
    customer.wishlist.includes(p.id)
  );

  const handleReorder = (orderId: string) => {
    const order = userOrders.find((o) => o.id === orderId);
    if (!order) return;
    for (const item of order.items) {
      addToCart(item.productId, item.variantId, item.quantity);
    }
    setCartOpen(true);
  };

  const completionPct =
    [customer.name, customer.phone, customer.email, customer.addresses[0]].filter(
      Boolean
    ).length * 25;

  const referralCode = `EASELY${(customer.name || "USER")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase()}50`;

  const handleShareReferral = () => {
    const text = `Shop on ${appConfig.appName} for 15-min essentials & books! Use code ${referralCode}`;
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-24">
      {/* Clean White Top Bar with <- and centered "Account" */}
      <header className="sticky top-0 z-30 border-b border-[#F3F4F6] bg-white px-4 py-3.5">
        <div className="relative mx-auto flex max-w-3xl items-center justify-center">
          <Link
            href="/"
            aria-label="Back to Home"
            className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827] hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-base font-extrabold text-[#111827]">Account</h1>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-6">
        {!customer.isLoggedIn ? (
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Sign in to {appConfig.appName}
              </h2>
              <p className="text-xs text-[#6B7280]">
                Sign in with Google or Email OTP to sync orders &amp; saved
                addresses
              </p>
            </div>
            <EmailOtpGoogleAuth
              nextPath="/account"
              onVerified={({ email, name, id }) =>
                loginCustomer(name, "", email, id)
              }
            />
          </div>
        ) : (
          <>
            {/* Profile Card */}
            <div className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E0F7FA] text-[#00796B]">
                    {customer.avatarUrl ? (
                      <img
                        src={customer.avatarUrl}
                        alt={customer.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-7 w-7" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-extrabold text-[#111827]">
                      {customer.name}
                    </h2>
                    <p className="truncate text-xs text-[#6B7280]">
                      {customer.phone || customer.email}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#6B7280]">
                      {appConfig.appName} since 2026
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSection("addresses")}
                className="mt-3 flex w-full items-center justify-between rounded-xl bg-[#FFF3E0]/70 px-3 py-2 text-xs font-extrabold text-[#D97706]"
              >
                <span>{completionPct}% profile complete</span>
                <span className="inline-flex items-center gap-0.5">
                  Complete profile <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            {/* 3-Column Quick Action Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <Link
                href="/orders"
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-center shadow-xs transition hover:border-[#00B14F]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E88E5]">
                  <Package className="h-5 w-5" />
                </span>
                <span className="text-xs font-extrabold text-[#111827]">
                  My Orders
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setSection("addresses")}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-center shadow-xs transition hover:border-[#00B14F]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F9EE] text-[#00B14F]">
                  <MapPin className="h-5 w-5" />
                </span>
                <span className="text-xs font-extrabold text-[#111827]">
                  Addresses
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSection("faqs")}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-center shadow-xs transition hover:border-[#00B14F]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E0] text-[#D97706]">
                  <HelpCircle className="h-5 w-5" />
                </span>
                <span className="text-xs font-extrabold text-[#111827]">
                  FAQs
                </span>
              </button>
            </div>

            {/* Split Refer & Earn Card */}
            <div className="flex overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white shadow-xs">
              <div className="flex-1 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#00796B]">
                  <Gift className="h-3.5 w-3.5 text-[#00B14F]" /> REFER &amp; EARN
                </div>
                <p className="text-sm font-extrabold text-[#111827]">
                  Invite friends &amp; earn rewards
                </p>
                <span className="inline-block rounded-lg border border-dashed border-[#00796B]/40 bg-[#E6F9EE] px-2.5 py-1 font-mono text-xs font-extrabold text-[#00796B]">
                  {referralCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleShareReferral}
                className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 bg-[#E0F7FA] px-2 text-xs font-extrabold text-[#00796B] hover:bg-[#B2EBF2]"
              >
                <Share2 className="h-4 w-4" />
                <span>{sharedCopied ? "Copied!" : "Share"}</span>
              </button>
            </div>

            {/* Clean White Menu List */}
            <div className="divide-y divide-[#F3F4F6] overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white shadow-xs text-xs">
              <button
                type="button"
                onClick={() => setSection("addresses")}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-[#00796B]" /> Saved addresses (
                  {customer.addresses.length})
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </button>

              <button
                type="button"
                onClick={() => setSection("wishlist")}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <Heart className="h-4 w-4 text-[#EC4899]" /> Wishlist (
                  {wishlistProducts.length})
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </button>

              <Link
                href="/orders"
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <Bell className="h-4 w-4 text-[#1E88E5]" /> Order updates &amp;
                  notifications ({userOrders.length})
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </Link>

              <button
                type="button"
                onClick={() => setSection("overview")}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <User className="h-4 w-4 text-[#00796B]" /> Account details
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </button>

              <a
                href={`https://wa.me/${appConfig.supportWhatsApp}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <MessageSquareWarning className="h-4 w-4 text-[#D97706]" /> My
                  complaints &amp; support
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </a>

              <Link
                href="/seller"
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#00796B] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <Store className="h-4 w-4" /> Seller Hub Portal
                </span>
                <ChevronRight className="h-4 w-4 text-[#00796B]" />
              </Link>
            </div>

            {/* Active Section Content */}
            {section === "orders" && (
              <div className="space-y-3">
                {userOrders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold text-[#111827]">
                        {o.id}
                      </p>
                      <span className="text-sm font-extrabold text-[#111827]">
                        {formatPrice(o.total)}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReorder(o.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#00B14F] px-3 py-1.5 text-xs font-bold text-[#00B14F]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reorder
                      </button>
                      <Link
                        href={`/orders/${o.id}`}
                        className="rounded-xl bg-[#00796B] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {section === "wishlist" && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {wishlistProducts.length === 0 ? (
                  <div className="col-span-full rounded-2xl border border-[#F3F4F6] bg-white p-6 text-center text-xs text-[#6B7280]">
                    Your wishlist is empty. Tap the heart icon on any product to
                    save it here.
                  </div>
                ) : (
                  wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))
                )}
              </div>
            )}

            {section === "addresses" && (
              <div className="space-y-2.5">
                {customer.addresses.length === 0 ? (
                  <div className="rounded-2xl border border-[#F3F4F6] bg-white p-6 text-center text-xs text-[#6B7280]">
                    No saved addresses yet. Add one during checkout.
                  </div>
                ) : (
                  customer.addresses.map((a, idx) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-[#F3F4F6] bg-white p-4 text-xs shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[#111827]">
                          {a.fullName} ({a.type})
                        </span>
                        {idx === 0 && (
                          <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1E88E5]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[#6B7280]">
                        {a.houseFlat}, {a.streetArea}, {a.town}, {a.district} —{" "}
                        {a.pincode}
                      </p>
                      <p className="mt-0.5 font-semibold text-[#111827]">
                        Phone: {a.phone}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {section === "faqs" && (
              <div className="rounded-2xl border border-[#F3F4F6] bg-white p-4 text-xs shadow-xs space-y-2">
                <p className="font-extrabold text-[#111827]">
                  Quick Help &amp; FAQs
                </p>
                <p className="text-[#6B7280]">
                  • <strong>Dispatch &amp; Delivery:</strong> Fast dispatch
                  across Kashmir &amp; pan-India.
                </p>
                <p className="text-[#6B7280]">
                  • <strong>Payments:</strong> Cash on Delivery (COD), UPI, Cards
                  &amp; Wallets via Razorpay.
                </p>
                <p className="text-[#6B7280]">
                  • <strong>Support:</strong> WhatsApp or call{" "}
                  {appConfig.supportPhone}.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
