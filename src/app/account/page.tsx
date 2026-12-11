"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Store,
  User,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import { EmailOtpGoogleAuth } from "@/components/auth/EmailOtpGoogleAuth";

export default function AccountPage() {
  const router = useRouter();
  const {
    customer,
    userOrders,
    products,
    loginCustomer,
    logoutCustomer,
    addToCart,
    setCartOpen,
  } = useStore();

  const [tab, setTab] = useState<"orders" | "wishlist" | "addresses">("orders");
  const [nameInput, setNameInput] = useState(customer.name);
  const [phoneInput, setPhoneInput] = useState(customer.phone);
  const [emailInput, setEmailInput] = useState(customer.email);

  const wishlistProducts = products.filter((p) =>
    customer.wishlist.includes(p.id)
  );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginCustomer(nameInput, phoneInput, emailInput);
  };

  const handleReorder = (orderId: string) => {
    const order = userOrders.find((o) => o.id === orderId);
    if (!order) return;
    for (const item of order.items) {
      addToCart(item.productId, item.variantId, item.quantity);
    }
    setCartOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:px-6">
      {/* Profile / Login Card */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
        {customer.isLoggedIn ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#0C831F]">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-[#111827]">
                  {customer.name}
                </h1>
                <p className="text-xs text-[#6B7280]">
                  {customer.phone} • {customer.email}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/seller"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs font-bold text-[#0C831F] hover:bg-[#F4F6F8]"
              >
                <Store className="h-4 w-4" /> Seller Hub
              </Link>
              <button
                type="button"
                onClick={logoutCustomer}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-extrabold text-[#111827]">
                  Sign in to {appConfig.appName}
                </h1>
                <p className="text-xs text-[#6B7280]">
                  Sign in with Google or Email OTP to sync orders & saved addresses
                </p>
              </div>
              <Link
                href="/seller"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#0C831F]"
              >
                <Store className="h-4 w-4" /> Open Seller Hub
              </Link>
            </div>

            <EmailOtpGoogleAuth
              nextPath="/account"
              defaultEmail={emailInput}
              title="Verify with Google or Email OTP"
              subtitle="Enter your Gmail or email address to receive a one-time code."
              onVerified={(user) => {
                loginCustomer(user.name, phoneInput, user.email);
              }}
            />

            <details className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <summary className="cursor-pointer text-xs font-bold text-[#6B7280]">
                Or quick phone/name sign-in
              </summary>
              <form
                onSubmit={handleLogin}
                className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4"
              >
                <input
                  type="text"
                  placeholder="Full Name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                />
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#0C831F] text-xs font-extrabold text-white hover:bg-[#096A19]"
                >
                  Continue
                </button>
              </form>
            </details>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto">
        {[
          {
            id: "orders" as const,
            label: `My Orders (${customer.isLoggedIn ? userOrders.length : 0})`,
            icon: Package,
          },
          {
            id: "wishlist" as const,
            label: `Wishlist (${customer.isLoggedIn ? wishlistProducts.length : 0})`,
            icon: Heart,
          },
          {
            id: "addresses" as const,
            label: `Saved Addresses (${customer.isLoggedIn ? customer.addresses.length : 0})`,
            icon: MapPin,
          },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-[#0C831F] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#111827]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {!customer.isLoggedIn ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
          <Package className="mx-auto h-8 w-8 text-[#9CA3AF]" />
          <h2 className="mt-2 text-sm font-extrabold text-[#111827]">
            Sign in to view your orders, wishlist &amp; saved addresses
          </h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Your order history is strictly private to your signed-in email account.
          </p>
        </div>
      ) : (
        <>
          {tab === "orders" && (
            <div className="space-y-3">
              {userOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
                  <Package className="mx-auto h-8 w-8 text-[#9CA3AF]" />
                  <p className="mt-2 text-sm font-extrabold text-[#111827]">
                    No orders yet for {customer.email || customer.name}
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Orders you place while signed in with this account will appear here.
                  </p>
                  <Link
                    href="/"
                    className="mt-4 inline-block rounded-xl bg-[#0C831F] px-5 py-2 text-xs font-extrabold text-white"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                userOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6F8] pb-2.5">
                <div>
                  <span className="text-sm font-extrabold text-[#111827]">
                    {order.id}
                  </span>
                  <span className="ml-2 text-xs text-[#6B7280]">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#0C831F]">
                    {order.status}
                  </span>
                  <span className="text-sm font-extrabold text-[#111827]">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#4B5563]">
                  {order.items.map((i) => `${i.title} (${i.quantity})`).join(", ")}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleReorder(order.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#0C831F] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#0C831F] hover:bg-[#0C831F] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reorder
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(`/orders/${order.id}`)}
                    className="rounded-xl bg-[#2874F0] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    Track & Invoice
                  </button>
                </div>
              </div>
            </div>
          ))
              )}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {wishlistProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {customer.addresses.map((addr) => (
            <div
              key={addr.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#111827]">
                  {addr.fullName}
                </span>
                <span className="rounded bg-[#F4F6F8] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6B7280]">
                  {addr.type}
                </span>
              </div>
              <p className="mt-1 text-[#4B5563]">
                {addr.houseFlat}, {addr.streetArea}, {addr.town}, {addr.district}{" "}
                — {addr.pincode}
              </p>
              <p className="mt-1 font-semibold text-[#111827]">
                Phone: {addr.phone}
              </p>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
