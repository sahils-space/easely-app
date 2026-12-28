"use client";

import React, { useEffect, useState } from "react";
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
  Monitor,
  Moon,
  Package,
  RotateCcw,
  Share2,
  Store,
  Sun,
  User,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/product/ProductCard";
import { EmailOtpGoogleAuth } from "@/components/auth/EmailOtpGoogleAuth";
import { resizeImageToDataUrl } from "@/lib/imageUpload";
import { ComplaintIssueType, OrderComplaint } from "@/types/store";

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
    "overview" | "orders" | "addresses" | "wishlist" | "complaints" | "faqs"
  >("overview");
  const [sharedCopied, setSharedCopied] = useState(false);
  const [complaints, setComplaints] = useState<OrderComplaint[]>([]);
  const [cmpOrderId, setCmpOrderId] = useState("");
  const [cmpIssueType, setCmpIssueType] = useState<ComplaintIssueType>("Damaged");
  const [cmpMessage, setCmpMessage] = useState("");
  const [cmpImageUrl, setCmpImageUrl] = useState("");
  const [cmpSubmitting, setCmpSubmitting] = useState(false);
  const [cmpFeedback, setCmpFeedback] = useState<string | null>(null);
  const [themeMode, setThemeMode] = useState<"light" | "dark" | "system">("light");
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);
  const [pushLoading, setPushLoading] = useState(false);

  useEffect(() => {
    if (!customer.isLoggedIn || !customer.email) return;
    fetch(`/api/push/subscribe?email=${encodeURIComponent(customer.email)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; subscribed?: boolean }) => {
        if (d.ok) setPushSubscribed(Boolean(d.subscribed));
      })
      .catch(() => undefined);
  }, [customer.isLoggedIn, customer.email]);

  const handleToggleOrderAlerts = async () => {
    if (!customer.email) return;
    setPushLoading(true);
    setPushStatusMsg(null);
    try {
      if (pushSubscribed) {
        await fetch(`/api/push/subscribe?email=${encodeURIComponent(customer.email)}`, {
          method: "DELETE",
        });
        setPushSubscribed(false);
        setPushStatusMsg("Order push alerts turned off.");
        return;
      }

      if (typeof window === "undefined" || !("Notification" in window)) {
        setPushStatusMsg("Browser push notifications are not supported here.");
        return;
      }

      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setPushStatusMsg("Notification permission was not granted.");
        return;
      }

      const cfgRes = await fetch(
        `/api/push/subscribe?email=${encodeURIComponent(customer.email)}`,
        { cache: "no-store" }
      );
      const cfg = (await cfgRes.json()) as {
        vapidConfigured?: boolean;
        vapidPublicKey?: string | null;
      };

      let subPayload: unknown = { permission: perm, updatedAt: new Date().toISOString() };
      if (cfg.vapidConfigured && cfg.vapidPublicKey && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: cfg.vapidPublicKey,
        });
        subPayload = sub.toJSON();
      }

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: customer.email, subscription: subPayload }),
      });
      setPushSubscribed(true);
      setPushStatusMsg(
        cfg.vapidConfigured
          ? "Order alerts enabled!"
          : "Order alert preference saved (VAPID keys pending on server)."
      );
    } catch {
      setPushStatusMsg("Could not update order alerts right now.");
    } finally {
      setPushLoading(false);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("easely_theme_v1");
      if (saved === "dark" || saved === "system" || saved === "light") {
        queueMicrotask(() => setThemeMode(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  const applyTheme = (mode: "light" | "dark" | "system") => {
    setThemeMode(mode);
    try {
      localStorage.setItem("easely_theme_v1", mode);
    } catch {
      // ignore
    }
    const isDark =
      mode === "dark" ||
      (mode === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
  };

  useEffect(() => {
    if (!customer.isLoggedIn || !customer.email) return;
    fetch(`/api/complaints?email=${encodeURIComponent(customer.email)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; complaints?: OrderComplaint[] }) => {
        if (d.ok && Array.isArray(d.complaints)) {
          setComplaints(d.complaints);
        }
      })
      .catch(() => undefined);
  }, [customer.isLoggedIn, customer.email]);

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    const orderId = cmpOrderId.trim() || userOrders[0]?.id || "";
    if (!orderId || !cmpMessage.trim()) {
      setCmpFeedback("Please select/enter an Order ID and describe your issue.");
      return;
    }
    const matchedOrder = userOrders.find((o) => o.id === orderId);
    const sellerId = matchedOrder?.sellerId || matchedOrder?.items[0]?.sellerId || "";
    const sellerName = matchedOrder?.items[0]?.brand || "Easely Store";
    setCmpSubmitting(true);
    setCmpFeedback(null);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          sellerId,
          sellerName,
          customerEmail: customer.email,
          customerName: customer.name,
          issueType: cmpIssueType,
          message: cmpMessage.trim(),
          imageUrl: cmpImageUrl || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        complaint?: OrderComplaint;
        error?: string;
      };
      if (data.ok && data.complaint) {
        setComplaints((prev) => [data.complaint!, ...prev]);
        setCmpMessage("");
        setCmpImageUrl("");
        setCmpFeedback("Complaint submitted! Track status & replies below.");
      } else {
        setCmpFeedback(data.error || "Could not submit complaint.");
      }
    } finally {
      setCmpSubmitting(false);
    }
  };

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
    const text = `Shop on ${appConfig.appName} — Your Everyday Marketplace. Use code ${referralCode}`;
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

              <Link
                href="/faqs"
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-center shadow-xs transition hover:border-[#00B14F]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E0] text-[#D97706]">
                  <HelpCircle className="h-5 w-5" />
                </span>
                <span className="text-xs font-extrabold text-[#111827]">
                  FAQs
                </span>
              </Link>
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

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-3 font-bold text-[#111827]">
                    <Bell className="h-4 w-4 text-[#00B14F]" /> Enable Order Alerts
                  </span>
                  {pushStatusMsg && (
                    <p className="mt-0.5 text-[11px] font-semibold text-[#00796B]">
                      {pushStatusMsg}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={pushLoading}
                  onClick={() => void handleToggleOrderAlerts()}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    pushSubscribed
                      ? "bg-[#00B14F] text-white"
                      : "border border-[#E5E7EB] bg-[#F7F8FA] text-[#111827]"
                  }`}
                >
                  {pushLoading ? "Saving..." : pushSubscribed ? "Enabled ✓" : "Enable"}
                </button>
              </div>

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

              <button
                type="button"
                onClick={() => setSection("complaints")}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#111827] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <MessageSquareWarning className="h-4 w-4 text-[#D97706]" /> My
                  complaints &amp; support ({complaints.length})
                </span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </button>

              <Link
                href="/seller"
                className="flex w-full items-center justify-between px-4 py-3.5 text-left font-bold text-[#00796B] hover:bg-[#F7F8FA]"
              >
                <span className="inline-flex items-center gap-3">
                  <Store className="h-4 w-4" /> Seller Hub Portal
                </span>
                <ChevronRight className="h-4 w-4 text-[#00796B]" />
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
                <span className="inline-flex items-center gap-3 font-bold text-[#111827]">
                  {themeMode === "dark" ? (
                    <Moon className="h-4 w-4 text-[#00B14F]" />
                  ) : themeMode === "system" ? (
                    <Monitor className="h-4 w-4 text-[#00796B]" />
                  ) : (
                    <Sun className="h-4 w-4 text-[#F59E0B]" />
                  )}
                  Appearance
                </span>
                <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-0.5 text-[11px] font-extrabold">
                  {(
                    [
                      { id: "light", label: "Light" },
                      { id: "dark", label: "Dark" },
                      { id: "system", label: "System" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyTheme(opt.id)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        themeMode === opt.id
                          ? "bg-[#00796B] text-white shadow-xs"
                          : "text-[#6B7280] hover:text-[#111827]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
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

            {section === "complaints" && (
              <div className="space-y-4">
                <form
                  onSubmit={handleSubmitComplaint}
                  className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs text-xs space-y-3"
                >
                  <p className="text-sm font-extrabold text-[#111827]">
                    Submit an Order Complaint
                  </p>
                  {cmpFeedback && (
                    <p className="rounded-xl bg-[#E6F9EE] px-3 py-2 font-bold text-[#00796B]">
                      {cmpFeedback}
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#6B7280]">
                        Order ID *
                      </label>
                      {userOrders.length > 0 ? (
                        <select
                          value={cmpOrderId || userOrders[0].id}
                          onChange={(e) => setCmpOrderId(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
                        >
                          {userOrders.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.id} • {formatPrice(o.total)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          placeholder="e.g. OM-2026-1234"
                          value={cmpOrderId}
                          onChange={(e) => setCmpOrderId(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 font-bold"
                        />
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#6B7280]">
                        Issue Type
                      </label>
                      <select
                        value={cmpIssueType}
                        onChange={(e) =>
                          setCmpIssueType(e.target.value as ComplaintIssueType)
                        }
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-bold"
                      >
                        {["Damaged", "Wrong Item", "Delivery Delay", "Refund", "Other"].map(
                          (t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Describe your issue..."
                    value={cmpMessage}
                    onChange={(e) => setCmpMessage(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] p-3 font-medium"
                  />
                  <div>
                    <label className="mb-1 block font-bold text-[#6B7280]">
                      Attach Photo (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await resizeImageToDataUrl(file, 600).catch(
                          () => ""
                        );
                        if (dataUrl) setCmpImageUrl(dataUrl);
                      }}
                      className="text-[11px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={cmpSubmitting}
                    className="h-10 rounded-xl bg-[#00796B] px-5 font-extrabold text-white hover:bg-[#00695C] disabled:opacity-60"
                  >
                    {cmpSubmitting ? "Submitting..." : "Submit Complaint"}
                  </button>
                </form>

                <div className="space-y-2.5">
                  {complaints.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#F3F4F6] bg-white p-4 text-xs shadow-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#111827]">
                          {c.id} • Order {c.orderId} ({c.issueType})
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            c.status === "Resolved"
                              ? "bg-[#E6F9EE] text-[#00B14F]"
                              : c.status === "In Review"
                                ? "bg-[#EAF2FF] text-[#1E88E5]"
                                : "bg-[#FFF3E0] text-[#B45309]"
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-[#4B5563]">{c.message}</p>
                      {c.reply && (
                        <div className="rounded-xl bg-[#EAF2FF]/70 p-2.5 font-semibold text-[#1E88E5]">
                          Support Reply: {c.reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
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
