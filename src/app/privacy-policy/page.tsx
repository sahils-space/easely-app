import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { appConfig } from "@/config/appConfig";

export default function PrivacyPolicyPage() {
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
            Privacy Policy
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="rounded-2xl border border-[#F3F4F6] bg-white p-6 shadow-xs space-y-4 text-xs leading-relaxed text-[#4B5563] sm:text-sm">
          <div className="flex items-center gap-2 text-[#00796B]">
            <ShieldCheck className="h-5 w-5" />
            <span className="font-extrabold">
              {appConfig.appName} ({appConfig.companyLegalName})
            </span>
          </div>
          <p>
            Last updated: December 2026 • Website:{" "}
            <span className="font-semibold text-[#111827]">easely.store</span>
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            1. Information We Collect
          </h2>
          <p>
            When you sign in with Google or place an order on{" "}
            {appConfig.appName}, we collect your name, email address, phone
            number, and delivery address solely to process orders, provide
            customer support, and display your private order history.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            2. How We Use Your Information
          </h2>
          <p>
            Your information is used strictly to fulfill orders, verify payments
            via Razorpay, send order notifications, and resolve support tickets.
            We never sell your personal data to third parties.
          </p>
          <h2 className="text-sm font-extrabold text-[#111827]">
            3. Contact &amp; Data Requests
          </h2>
          <p>
            For any privacy questions or data deletion requests, contact{" "}
            {appConfig.appName} Support at{" "}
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
