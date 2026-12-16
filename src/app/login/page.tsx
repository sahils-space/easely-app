"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { EaselyGoogleSignInScreen } from "@/components/auth/EaselyGoogleSignInScreen";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { customer, isHydrated } = useStore();
  const nextPath = searchParams.get("next") || "/";

  useEffect(() => {
    if (isHydrated && customer.isLoggedIn) {
      router.replace(nextPath);
    }
  }, [isHydrated, customer.isLoggedIn, nextPath, router]);

  return <EaselyGoogleSignInScreen nextPath={nextPath} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<EaselyGoogleSignInScreen nextPath="/" />}>
      <LoginContent />
    </Suspense>
  );
}
