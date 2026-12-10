"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Home, Search, ShoppingCart, User } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartTotals, setCartOpen } = useStore();

  // Hide bottom nav inside /admin so seller tables have full height
  if (pathname.startsWith("/admin")) return null;

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  return (
    <nav className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md md:hidden">
      <div className="grid h-16 grid-cols-5 items-center px-1">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive("/") ? "text-[#0C831F]" : "text-[#6B7280]"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </Link>

        <Link
          href="/categories"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive("/categories") ? "text-[#0C831F]" : "text-[#6B7280]"
          }`}
        >
          <Grid2X2 className="h-5 w-5" />
          <span>Categories</span>
        </Link>

        <Link
          href="/search"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive("/search") ? "text-[#0C831F]" : "text-[#6B7280]"
          }`}
        >
          <Search className="h-5 w-5" />
          <span>Search</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#6B7280]"
        >
          <div className="relative">
            <ShoppingCart className="h-5 w-5" />
            {cartTotals.itemCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0C831F] px-1 text-[10px] font-bold text-white">
                {cartTotals.itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>

        <Link
          href="/account"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive("/account") ? "text-[#0C831F]" : "text-[#6B7280]"
          }`}
        >
          <User className="h-5 w-5" />
          <span>Account</span>
        </Link>
      </div>
    </nav>
  );
}
