import React from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { appConfig } from "@/config/appConfig";

export default function TermsPage() {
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
            Terms &amp; Conditions
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="rounded-2xl border border-[#F3F4F6] bg-white p-6 shadow-xs space-y-4 text-xs leading-relaxed text-[#4B5563] sm:text-sm">
          <div className="flex items-center gap-2 text-[#00796B]">
            <FileText className="h-5 w-5" />
            <span className="font-extrabold">
              {appConfig.appName} Marketplace Terms
            </span>
          </div>
          <p>
            By accessing or ordering on{" "}
            <span className="font-semibold text-[#111827]">easely.store</span>,
            you agree to these Terms of Service.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            1. Marketplace &amp; Verified Sellers
          </h2>
          <p>
            {appConfig.appName} connects customers with verified independent
            sellers. Product pricing, stock availability, and dispatch timelines
            are managed by each respective seller.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            2. Orders, Payments &amp; Cancellations
          </h2>
          <p>
            Orders may be paid online via Razorpay or via Cash on Delivery (COD).
            Customers can cancel orders directly from their Orders screen before
            dispatch.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            3. Support
          </h2>
          <p>
            Need help? Reach us at{" "}
            <span className="font-semibold text-[#111827]">
              {appConfig.supportPhone}
            </span>{" "}
            or{" "}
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
