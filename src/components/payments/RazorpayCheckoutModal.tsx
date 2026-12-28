"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  method: "UPI" | "CARD" | "NETBANKING" | "WALLET";
}

interface RazorpayCheckoutModalProps {
  open: boolean;
  amountInRupees: number;
  orderId: string;
  title: string;
  description: string;
  prefillName?: string;
  prefillPhone?: string;
  prefillEmail?: string;
  onSuccess: (payload: RazorpaySuccessPayload) => void;
  onClose: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export async function createRazorpayOrder(params: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{
  mode: "live" | "live_key_only" | "test_simulator";
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}> {
  const res = await fetch("/api/razorpay/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error("Unable to initialize Razorpay checkout");
  }
  return res.json();
}

export async function launchLiveRazorpay(params: {
  keyId: string;
  orderId: string;
  easelyOrderId?: string;
  amount: number;
  name: string;
  description: string;
  prefillName?: string;
  prefillPhone?: string;
  prefillEmail?: string;
  onVerifying?: () => void;
  onPendingConfirmation?: (info: { orderId?: string; paymentId: string }) => void;
  onSuccess: (payload: RazorpaySuccessPayload) => void;
  onDismiss: () => void;
}): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!window.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
      document.body.appendChild(script);
    }).catch(() => undefined);
  }
  if (!window.Razorpay) return false;

  const options: Record<string, unknown> = {
    key: params.keyId,
    amount: params.amount,
    currency: "INR",
    name: params.name,
    description: params.description,
    prefill: {
      name: params.prefillName,
      email: params.prefillEmail,
      contact: params.prefillPhone,
    },
    theme: { color: "#2874F0" },
    notes: params.easelyOrderId ? { easelyOrderId: params.easelyOrderId } : undefined,
    handler: async (response: {
      razorpay_payment_id: string;
      razorpay_order_id?: string;
      razorpay_signature?: string;
    }) => {
      params.onVerifying?.();
      try {
        if (params.orderId && response.razorpay_signature) {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: params.easelyOrderId,
              razorpay_order_id: response.razorpay_order_id || params.orderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          if (!verifyRes.ok) {
            // Payment was received by Razorpay; do NOT silently drop the user or ask them to pay again.
            console.error("[RAZORPAY_CLIENT_VERIFY_FAILED]", verifyRes.status);
            params.onPendingConfirmation?.({
              orderId: params.easelyOrderId,
              paymentId: response.razorpay_payment_id,
            });
            return;
          }
        }
        params.onSuccess({
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id || params.orderId || "direct_checkout",
          method: "UPI",
        });
      } catch (err) {
        console.error("[RAZORPAY_CLIENT_VERIFY_NETWORK_ERROR]", err);
        params.onPendingConfirmation?.({
          orderId: params.easelyOrderId,
          paymentId: response.razorpay_payment_id,
        });
      }
    },
    modal: {
      ondismiss: params.onDismiss,
    },
  };
  if (params.orderId) {
    options.order_id = params.orderId;
  }
  const rzp = new window.Razorpay(options);
  rzp.open();
  return true;
}

export function RazorpayCheckoutModal({
  open,
  amountInRupees,
  orderId,
  title,
  description,
  prefillName,
  prefillPhone,
  prefillEmail,
  onSuccess,
  onClose,
}: RazorpayCheckoutModalProps) {
  const [tab, setTab] = useState<"UPI" | "CARD" | "NETBANKING" | "WALLET">("UPI");
  const [upiId, setUpiId] = useState("merchant@okaxis");
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    setTimeout(() => {
      const paymentId = `pay_Rzp${Math.random().toString(36).slice(2, 11)}`;
      setProcessing(false);
      onSuccess({
        razorpay_payment_id: paymentId,
        razorpay_order_id: orderId,
        method: tab,
      });
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Razorpay Checkout"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
        {/* Razorpay Branded Header */}
        <div className="bg-[#1B3B82] p-4 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 font-extrabold text-white">
                {appConfig.appName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-extrabold">{title}</p>
                <p className="text-[11px] text-white/80">{description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Razorpay Checkout"
              className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex items-baseline justify-between border-t border-white/15 pt-3">
            <span className="text-xs text-white/80">Total Payable</span>
            <span className="text-2xl font-extrabold">
              {formatPrice(amountInRupees)}
            </span>
          </div>
        </div>

        {/* Contact Strip */}
        {(prefillPhone || prefillEmail) && (
          <div className="border-b border-[#E5E7EB] bg-[#F4F6F8] px-4 py-2 text-[11px] text-[#4B5563]">
            Paying as <span className="font-bold text-[#111827]">{prefillName || "Customer"}</span>{" "}
            {prefillPhone ? `• ${prefillPhone}` : ""} {prefillEmail ? `• ${prefillEmail}` : ""}
          </div>
        )}

        {/* Payment Method Tabs */}
        <form onSubmit={handlePay} className="p-4 space-y-4 text-xs">
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: "UPI" as const, label: "UPI / QR", icon: Smartphone },
              { id: "CARD" as const, label: "Card", icon: CreditCard },
              { id: "NETBANKING" as const, label: "Bank", icon: Building2 },
              { id: "WALLET" as const, label: "Wallet", icon: Wallet },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTab(m.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 font-bold transition ${
                    tab === m.id
                      ? "border-[#2874F0] bg-[#EFF6FF] text-[#2874F0]"
                      : "border-[#E5E7EB] text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px]">{m.label}</span>
                </button>
              );
            })}
          </div>

          {tab === "UPI" && (
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3">
              <p className="font-bold text-[#111827]">
                Pay via GPay, PhonePe, Paytm or UPI ID
              </p>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@okaxis"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-medium"
              />
            </div>
          )}

          {tab === "CARD" && (
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3">
              <input
                type="text"
                defaultValue="4111 •••• •••• 1111"
                placeholder="Card Number"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-medium"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  defaultValue="12/28"
                  placeholder="MM/YY"
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 font-medium"
                />
                <input
                  type="password"
                  defaultValue="123"
                  placeholder="CVV"
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 font-medium"
                />
              </div>
            </div>
          )}

          {tab === "NETBANKING" && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3">
              <select className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold">
                <option>HDFC Bank</option>
                <option>State Bank of India (SBI)</option>
                <option>ICICI Bank</option>
                <option>J&amp;K Bank</option>
              </select>
            </div>
          )}

          {tab === "WALLET" && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-3">
              <select className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 font-semibold">
                <option>PhonePe Wallet</option>
                <option>Amazon Pay</option>
                <option>Paytm Wallet</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2874F0] text-sm font-extrabold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {processing ? (
              "Verifying Razorpay Payment..."
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Pay {formatPrice(amountInRupees)} Now
              </>
            )}
          </button>

          <div className="flex items-center justify-between text-[10px] text-[#6B7280]">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-[#0C831F]" /> Secured by Razorpay
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#2874F0]" /> Test Mode Ready
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
