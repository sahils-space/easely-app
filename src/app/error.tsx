"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log safely without exposing sensitive info to UI
    console.error("App boundary error:", error?.message);
  }, [error]);

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#F3F4F6] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-amber-600">
          Something Went Wrong
        </p>
        <h1 className="mt-1 text-xl font-black text-[#111827]">
          Quick hiccup loading this page
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
          Please try again or return to the Easely home screen.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00796B] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#00695C]"
          >
            <RotateCcw className="h-4 w-4" /> Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-5 py-2.5 text-xs font-extrabold text-[#111827] transition hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
