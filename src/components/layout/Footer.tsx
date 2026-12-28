"use client";

import React from "react";
import Link from "next/link";
import { Mail, MessageCircle, Phone, ShieldCheck, Truck, Zap } from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const { categories } = useStore();

  return (
    <footer className="no-print mt-12 border-t border-[#E5E7EB] bg-white pb-20 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Trust Badges */}
        <div className="mb-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F6F8] p-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#0C831F]">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Fast Dispatch</p>
              <p className="text-xs text-[#6B7280]">Quick order processing across Kashmir</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2874F0]">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Deep Multi-Category Catalog</p>
              <p className="text-xs text-[#6B7280]">Electronics, fashion, books & more</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF9900]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">100% Genuine & Easy Returns</p>
              <p className="text-xs text-[#6B7280]">Verified sellers & secure checkout</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <img src={appConfig.logoUrl} alt={appConfig.appName} className="h-8 w-8 rounded-lg" />
              <span className="text-lg font-extrabold text-[#111827]">
                {appConfig.appName}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
              {appConfig.tagline} {appConfig.companyLegalName}
            </p>
            <p className="mt-2 text-[11px] text-[#6B7280]">
              {appConfig.companyAddress}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#111827]">
              Categories
            </h3>
            <ul className="grid grid-cols-2 gap-1.5 text-xs text-[#6B7280]">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categories?cat=${cat.slug}`}
                    className="hover:text-[#0C831F]"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#111827]">
              Quick Links
            </h3>
            <ul className="space-y-1.5 text-xs text-[#6B7280]">
              <li><Link href="/account" className="hover:text-[#0C831F]">My Account & Orders</Link></li>
              <li><Link href="/faqs" className="hover:text-[#0C831F]">FAQs &amp; Help</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#0C831F]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#0C831F]">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#0C831F]">Refund Policy</Link></li>
              <li><Link href="/seller" className="font-semibold text-[#0C831F] hover:underline">Sell on {appConfig.appName} (Seller Hub)</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#111827]">
              Customer Support
            </h3>
            <ul className="space-y-2 text-xs text-[#6B7280]">
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#0C831F]" />
                <span>{appConfig.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#2874F0]" />
                <span>{appConfig.supportEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-3.5 w-3.5 text-[#0C831F]" />
                <a
                  href={`https://wa.me/${appConfig.supportWhatsApp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#0C831F]"
                >
                  WhatsApp Helpdesk
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280] sm:flex-row">
          <p>© {new Date().getFullYear()} {appConfig.companyLegalName.replace(/\.+$/, "")}. All rights reserved.</p>
          <p>GSTIN: {appConfig.gstNumber}</p>
        </div>
      </div>
    </footer>
  );
}
