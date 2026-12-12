"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Clock, Heart, Minus, Plus, Star } from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";
import { Product } from "@/types/store";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const {
    cart,
    addToCart,
    updateCartQty,
    customer,
    toggleWishlist,
    getSellerById,
  } = useStore();
  const seller = getSellerById(product.sellerId);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const primaryVariant = product.variants[0];
  if (!primaryVariant) return null;

  const cartItem = cart.find(
    (i) => i.productId === product.id && i.variantId === primaryVariant.id
  );
  const qty = cartItem?.quantity ?? 0;

  const discountPct =
    primaryVariant.mrp > primaryVariant.price
      ? Math.round(
          ((primaryVariant.mrp - primaryVariant.price) / primaryVariant.mrp) * 100
        )
      : 0;

  const isWishlisted = customer.wishlist.includes(product.id);
  const outOfStock = primaryVariant.stock <= 0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className={`tilt-3d group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white transition hover:shadow-lg ${
        compact ? "w-40 shrink-0 sm:w-48" : "w-full"
      }`}
    >
      {/* Top Badges & Wishlist */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F8F9FA]">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={product.images[0]}
            alt={product.title}
            onError={(e) => {
              e.currentTarget.src = "/images/products/kashmiri-red-apples.jpg";
            }}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </Link>

        {discountPct > 0 && (
          <span className="absolute left-2 top-2 rounded-md bg-[#2874F0] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            {discountPct}% OFF
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label="Toggle Wishlist"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#6B7280] shadow-xs transition hover:scale-110"
        >
          <Heart
            className={`h-3.5 w-3.5 ${
              isWishlisted ? "fill-red-500 text-red-500" : ""
            }`}
          />
        </button>

        {product.quickDelivery && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-[#0C831F] shadow-xs">
            <Clock className="h-2.5 w-2.5" />
            15 MINS
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          <div className="mb-1 flex items-center justify-between gap-1">
            <span className="truncate rounded bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280]">
              {primaryVariant.label}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#111827]">
              <Star className="h-3 w-3 fill-[#FF9900] text-[#FF9900]" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug text-[#111827] hover:text-[#2874F0] sm:text-sm"
          >
            {product.title}
          </Link>

          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-[#6B7280]">
            {seller ? (
              <Link
                href={`/shop/${getSellerSlug(seller)}`}
                className="inline-flex min-w-0 items-center gap-1.5 hover:text-[#2874F0] hover:underline"
              >
                {seller.logoUrl && (
                  <img
                    src={seller.logoUrl}
                    alt={seller.storeName}
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#E5E7EB] object-cover"
                  />
                )}
                <span className="truncate">{seller.storeName}</span>
                {seller.isOfficialVerified && (
                  <BadgeCheck
                    aria-label="Official Verified Seller"
                    className="h-3.5 w-3.5 shrink-0 text-[#2874F0]"
                  />
                )}
              </Link>
            ) : (
              <span className="truncate">{appConfig.appName}</span>
            )}
          </div>
        </div>

        {/* Price + Smart ADD / Stepper */}
        <div className="mt-2.5 flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#111827] sm:text-base">
              {formatPrice(primaryVariant.price)}
            </div>
            {primaryVariant.mrp > primaryVariant.price && (
              <div className="text-[11px] text-[#6B7280] line-through">
                {formatPrice(primaryVariant.mrp)}
              </div>
            )}
          </div>

          {outOfStock ? (
            <span className="rounded-lg border border-[#E5E7EB] bg-[#F4F6F8] px-2 py-1.5 text-[10px] font-bold text-[#6B7280]">
              Sold Out
            </span>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product.id, primaryVariant.id, 1)}
              className="rounded-lg border border-[#0C831F] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-extrabold text-[#0C831F] transition hover:bg-[#0C831F] hover:text-white active:scale-95"
            >
              ADD
            </button>
          ) : (
            <div className="flex items-center rounded-lg bg-[#0C831F] text-white shadow-xs">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() =>
                  updateCartQty(product.id, primaryVariant.id, qty - 1)
                }
                className="px-2 py-1.5 hover:bg-[#096A19] rounded-l-lg"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-5 text-center text-xs font-extrabold">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  updateCartQty(product.id, primaryVariant.id, qty + 1)
                }
                className="px-2 py-1.5 hover:bg-[#096A19] rounded-r-lg"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
