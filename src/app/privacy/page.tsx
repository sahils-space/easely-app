import React from "react";
import { appConfig } from "@/config/appConfig";

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-4 text-sm text-[#374151]">
        <h1 className="text-2xl font-extrabold text-[#111827]">
          Privacy Policy — {appConfig.appName}
        </h1>
        <p className="text-xs text-[#6B7280]">
          Effective Date: {new Date().getFullYear()} • {appConfig.companyLegalName}
        </p>

        <p>
          {appConfig.appName} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) respects your privacy. This Privacy Policy explains how we collect, use, and protect your information when you use the {appConfig.appName} mobile application and website.
        </p>

        <h2 className="text-base font-bold text-[#111827]">1. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Contact and delivery details (Name, Phone Number, Email, Delivery Address, Pincode).</li>
          <li>Order, cart, and seller onboarding records required to fulfill deliveries and payouts.</li>
          <li>Payment transaction references processed securely via Razorpay (we never store raw card or UPI PINs).</li>
        </ul>

        <h2 className="text-base font-bold text-[#111827]">2. How We Use Your Information</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>To process orders, verify delivery zones, and deliver products on time.</li>
          <li>To verify seller accounts, calculate payouts, and prevent fraud.</li>
          <li>To provide customer support via {appConfig.supportEmail} and {appConfig.supportPhone}.</li>
        </ul>

        <h2 className="text-base font-bold text-[#111827]">3. Data Deletion &amp; Contact</h2>
        <p>
          You may request deletion of your account or order data anytime by emailing{" "}
          <span className="font-semibold text-[#111827]">{appConfig.supportEmail}</span> or calling{" "}
          <span className="font-semibold text-[#111827]">{appConfig.supportPhone}</span>.
        </p>
      </div>
    </div>
  );
}
