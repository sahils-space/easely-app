"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, ShieldCheck } from "lucide-react";
import { appConfig } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

interface EaselyGoogleSignInScreenProps {
  nextPath?: string;
}

export function EaselyGoogleSignInScreen({
  nextPath = "/",
}: EaselyGoogleSignInScreenProps) {
  const { platformSettings } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinueWithGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/auth/google?next=${encodeURIComponent(nextPath || "/")}`
      );
      const data = (await res.json()) as {
        enabled?: boolean;
        url?: string;
        error?: string;
      };
      if (data.enabled && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(
        data.error || "Google Sign-In is currently unavailable. Please try again."
      );
    } catch {
      setError("Could not connect to Google Sign-In. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10"
      style={{
        background: "linear-gradient(160deg, #00796B 0%, #004D40 100%)",
      }}
    >
      <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-white p-7 text-center shadow-2xl">
        {/* Easely Brand Logo */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E6F9EE] p-2.5 shadow-xs">
          <img
            src={appConfig.logoUrl}
            alt={platformSettings.appName}
            className="h-full w-full object-contain"
          />
        </div>

        <h1 className="mt-4 text-2xl font-black tracking-tight text-[#111827]">
          Welcome to {platformSettings.appName}
        </h1>
        <p className="mt-1 text-xs font-bold text-[#00796B]">
          {appConfig.tagline}
        </p>
        <p className="mt-1 text-xs font-medium leading-relaxed text-[#6B7280] sm:text-sm">
          Sign in with your Google account to start shopping
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600">
            {error}
          </div>
        )}

        {/* Primary CTA: Full-width Continue with Google */}
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleContinueWithGoogle()}
          className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#F7F8FA] active:scale-[0.99] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#00796B]" />
          ) : (
            <svg
              aria-hidden="true"
              className="h-5 w-5 shrink-0"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>{loading ? "Connecting to Google..." : "Continue with Google"}</span>
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#6B7280]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00B14F]" />
          <span>Safe, verified sign-in powered by Google</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-[#F3F4F6] pt-3 text-[11px] font-semibold text-[#6B7280]">
          <Link href="/privacy-policy" className="hover:text-[#00796B] hover:underline">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-[#00796B] hover:underline">
            Terms
          </Link>
          <span>•</span>
          <Link href="/refund-policy" className="hover:text-[#00796B] hover:underline">
            Refund Policy
          </Link>
          <span>•</span>
          <Link href="/faqs" className="hover:text-[#00796B] hover:underline">
            FAQs
          </Link>
        </div>
      </div>
    </div>
  );
}
