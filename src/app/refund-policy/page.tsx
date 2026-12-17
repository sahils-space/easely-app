import React from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { appConfig } from "@/config/appConfig";

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-16">
      <header className="border-b border-[#F3F4F6] bg-white px-4 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827] hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-base font-extrabold text-[#111827]">
            Refund &amp; Cancellation Policy
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="rounded-2xl border border-[#F3F4F6] bg-white p-6 shadow-xs space-y-4 text-xs leading-relaxed text-[#4B5563] sm:text-sm">
          <div className="flex items-center gap-2 text-[#00796B]">
            <RotateCcw className="h-5 w-5" />
            <span className="font-extrabold">
              {appConfig.appName} Refund &amp; Return Policy
            </span>
          </div>
          <h2 className="text-sm font-extrabold text-[#111827]">
            1. Pre-Dispatch Cancellations
          </h2>
          <p>
            You can cancel any order from your Orders page before the seller
            marks it as Dispatched. Prepaid orders cancelled prior to dispatch
            are refunded to the original payment method within 5–7 business
            days.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            2. Damaged or Wrong Items
          </h2>
          <p>
            If you receive a damaged, defective, or wrong item, submit a
            complaint under Account → My Complaints within 48 hours of delivery
            with your Order ID and an optional photo.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            3. Support Contact
          </h2>
          <p>
            Call or WhatsApp{" "}
            <span className="font-semibold text-[#111827]">
              {appConfig.supportPhone}
            </span>{" "}
            or email{" "}
            <span className="font-semibold text-[#111827]">
              {appConfig.supportEmail}
            </span>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
