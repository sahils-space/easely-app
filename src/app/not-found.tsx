import React from "react";
import Link from "next/link";
import { ArrowLeft, Grid2X2, SearchX } from "lucide-react";
import { appConfig } from "@/config/appConfig";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#F3F4F6] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F9EE] text-[#00796B]">
          <SearchX className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-[#00B14F]">
          404 • Page Not Found
        </p>
        <h1 className="mt-1 text-xl font-black text-[#111827]">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
          The link may have moved or the product is no longer listed on{" "}
          {appConfig.appName}.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00796B] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#00695C]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
          <Link
            href="/categories"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-5 py-2.5 text-xs font-extrabold text-[#111827] transition hover:bg-[#E5E7EB]"
          >
            <Grid2X2 className="h-4 w-4 text-[#00B14F]" /> Browse Categories
          </Link>
        </div>
      </div>
    </div>
  );
}
