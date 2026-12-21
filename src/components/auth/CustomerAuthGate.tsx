"use client";

import React, { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { captureReferralFromSearch } from "@/lib/referral";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { EaselyGoogleSignInScreen } from "@/components/auth/EaselyGoogleSignInScreen";
import { appConfig } from "@/config/appConfig";

const PUBLIC_EXEMPT_PREFIXES = [
  "/login",
  "/auth/callback",
  "/seller",
  "/admin",
  "/faqs",
  "/privacy",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
];

function GateInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { customer, isHydrated } = useStore();

  const isPublicExempt = PUBLIC_EXEMPT_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const requiresAuth = !isPublicExempt;

  // Build full path so post-login redirect returns cleanly to original page
  const qs = searchParams.toString();
  const fullPath = qs ? `${pathname}?${qs}` : pathname || "/";

  useEffect(() => {
    if (qs) captureReferralFromSearch(qs);
  }, [qs]);

  if (pathname.startsWith("/login")) {
    return <main className="min-h-screen">{children}</main>;
  }

  if (!requiresAuth) {
    return (
      <>
        <Header />
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
        <MobileBottomNav />
        <CartDrawer />
      </>
    );
  }

  if (!isHydrated) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{
          background: "linear-gradient(160deg, #00796B 0%, #004D40 100%)",
        }}
      >
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-white/95 p-2.5 shadow-lg">
          <img
            src={appConfig.logoUrl}
            alt={appConfig.appName}
            className="h-full w-full object-contain"
          />
        </div>
      </div>
    );
  }

  if (!customer.isLoggedIn) {
    return <EaselyGoogleSignInScreen nextPath={fullPath} />;
  }

  return (
    <>
      <Header />
      <main className="min-h-[70vh]">{children}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
    </>
  );
}

export function CustomerAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div
          className="flex min-h-screen items-center justify-center"
          style={{
            background: "linear-gradient(160deg, #00796B 0%, #004D40 100%)",
          }}
        />
      }
    >
      <GateInner>{children}</GateInner>
    </React.Suspense>
  );
}
