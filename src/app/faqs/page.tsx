import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { appConfig } from "@/config/appConfig";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about ordering, ₹80 delivery, free delivery above ₹1,299 and pincode 193121, COD/UPI payments, cancellations, and selling on Easely.",
  alternates: {
    canonical: "/faqs",
  },
};

const FAQS = [
  {
    q: "How do I place an order on Easely?",
    a: "Sign in with your Google account, browse categories or Official Brand Stores, tap + to add items to your cart, and complete checkout with Cash on Delivery or Online Payment (UPI / Cards / Wallets).",
  },
  {
    q: "What does Fast Dispatch mean?",
    a: "Verified sellers on Easely process and dispatch orders quickly across Jammu & Kashmir and pan-India, providing courier tracking details as soon as your package is shipped.",
  },
  {
    q: "What are the delivery charges on Easely?",
    a: "Standard delivery is ₹80 per order. Delivery is automatically FREE on orders above ₹1,299, on products marked Free Delivery by the seller, and for all orders shipped to pincode 193121.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept Cash on Delivery (COD) as well as secure Online Payments (UPI, Credit/Debit Cards, Netbanking, and Wallets) powered by Razorpay.",
  },
  {
    q: "Can I cancel my order?",
    a: "Yes. You can cancel any order directly from the Orders screen before it is marked Dispatched by the seller.",
  },
  {
    q: "How do returns, damaged items, or complaints work?",
    a: "Open Account → My Complaints, select your Order ID and issue type (Damaged, Wrong Item, Delivery Delay, Refund), and submit your ticket. You can track status updates and support replies right inside your account.",
  },
  {
    q: "How can I sell my products on Easely?",
    a: `Visit the Seller Hub (/seller), sign in with Google or Email OTP, complete the one-time ₹${appConfig.sellerRegistrationFee} onboarding verification, and start uploading products to your own Brand Shop.`,
  },
];

export default function FaqsPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <header className="border-b border-[#F3F4F6] bg-white px-4 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827] hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-base font-extrabold text-[#111827]">
            Frequently Asked Questions
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-3 px-4 py-6">
        <div className="flex items-center gap-2 rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs">
          <HelpCircle className="h-5 w-5 text-[#00796B]" />
          <div>
            <p className="text-sm font-extrabold text-[#111827]">
              {appConfig.appName} Help Center
            </p>
            <p className="text-xs text-[#6B7280]">
              Ordering, Fast Dispatch, COD/Prepaid, cancellations, returns &amp;
              seller onboarding
            </p>
          </div>
        </div>

        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs space-y-1.5"
          >
            <h2 className="text-xs font-extrabold text-[#111827] sm:text-sm">
              {item.q}
            </h2>
            <p className="text-xs leading-relaxed text-[#4B5563]">{item.a}</p>
          </div>
        ))}
      </main>
    </div>
  );
}
