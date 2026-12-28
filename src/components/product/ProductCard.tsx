"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck, Heart, Minus, Plus, Sparkles, Star } from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { getSellerSlug } from "@/lib/shopWindows";
import { Product } from "@/types/store";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

const PASTEL_PILLS = [
  "bg-[#FFF3E0] text-[#B45309]",
  "bg-[#FCE4EC] text-[#BE185D]",
  "bg-[#E0F7FA] text-[#00796B]",
];

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const {
    cart,
    addToCart,
    updateCartQty,
    customer,
    toggleWishlist,
    getSellerById,
    getEffectivePrice,
    sellers,
  } = useStore();
  const seller = getSellerById(product.sellerId);
  const primaryVariant = product.variants[0];
  if (!primaryVariant) return null;

  const cartItem = cart.find(
    (i) => i.productId === product.id && i.variantId === primaryVariant.id
  );
  const qty = cartItem?.quantity ?? 0;

  const effectivePrice = getEffectivePrice(product.id, primaryVariant.price);
  const isFlashSale = effectivePrice < primaryVariant.price;
  const mrp = Math.max(primaryVariant.mrp, primaryVariant.price);
  const savings = Math.max(0, mrp - effectivePrice);
  const discountPct =
    mrp > effectivePrice
      ? Math.round((savings / mrp) * 100)
      : 0;

  const isWishlisted = customer.wishlist.includes(product.id);
  const storePaused = Boolean(seller && (seller.isPaused || seller.status !== "active"));
  const outOfStock = primaryVariant.stock <= 0 || storePaused;

  const tagPills = [
    primaryVariant.label,
    product.tags.includes("best-seller")
      ? "Bestseller"
      : product.quickDelivery
        ? "Fast"
        : "Fresh",
  ].slice(0, 2);

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#F3F4F6] bg-white shadow-xs transition duration-200 hover:shadow-md active:scale-[0.98] ${
        compact ? "w-40 shrink-0 sm:w-48" : "w-full"
      }`}
    >
      {/* Product Image + Floating Badges + Bottom-Right Green Quick-Add */}
      <div className="relative aspect-square w-full overflow-hidden rounded-t-2xl bg-[#F7F8FA]">
        <Link href={`/product/${product.slug}`} prefetch={true} className="block h-full w-full">
          <img
            src={product.images[0]}
            alt={product.title}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.src = "/images/products/kashmiri-red-apples.jpg";
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Top-left Pink/Purple New, Flash or Discount Badge */}
        {isFlashSale ? (
          <span className="absolute left-2 top-2 rounded-full bg-[#FF9900] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            ⚡ FLASH {discountPct}% OFF
          </span>
        ) : discountPct > 0 ? (
          <span className="absolute left-2 top-2 rounded-full bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            ✦ {discountPct}% OFF
          </span>
        ) : (
          <span className="absolute left-2 top-2 rounded-full bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            ✦ New
          </span>
        )}

        {/* Top-right Wishlist */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label="Toggle Wishlist"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#6B7280] shadow-xs transition hover:scale-105"
        >
          <Heart
            className={`h-3.5 w-3.5 ${
              isWishlisted ? "fill-red-500 text-red-500" : ""
            }`}
          />
        </button>

        {/* Bottom-left Dot Badge */}
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-[#111827] shadow-xs">
          <span className="h-2 w-2 rounded-full bg-[#00B14F]" />
          {product.deliveryType === "free"
            ? "Free Delivery"
            : product.quickDelivery
              ? "Fast Dispatch"
              : "Verified"}
        </span>

        {/* Bottom-right Solid Bright-Green "+" Quick-Add or Stepper */}
        <div className="absolute bottom-2 right-2">
          {outOfStock ? (
            <span className="rounded-lg bg-gray-200 px-2 py-1 text-[10px] font-bold text-gray-700">
              {storePaused ? "Store Paused" : "Out of Stock"}
            </span>
          ) : qty === 0 ? (
            <button
              type="button"
              aria-label={`Add ${product.title}`}
              onClick={() => addToCart(product.id, primaryVariant.id, 1)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#00B14F] text-white shadow-md shadow-[#00B14F]/30 transition hover:bg-[#009944] active:scale-95"
            >
              <Plus className="h-4 w-4 stroke-[2.75]" />
            </button>
          ) : (
            <div className="flex h-8 items-center rounded-xl bg-[#00B14F] px-1 text-white shadow-md shadow-[#00B14F]/30">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() =>
                  updateCartQty(product.id, primaryVariant.id, qty - 1)
                }
                className="flex h-6 w-6 items-center justify-center rounded-lg hover:bg-black/10"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[18px] text-center text-xs font-extrabold">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  updateCartQty(product.id, primaryVariant.id, qty + 1)
                }
                className="flex h-6 w-6 items-center justify-center rounded-lg hover:bg-black/10"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-1">
            <div className="flex flex-wrap items-center gap-1">
              {tagPills.map((pill, idx) => (
                <span
                  key={`${pill}-${idx}`}
                  className={`max-w-[85px] truncate rounded-full px-2 py-0.5 text-[9px] font-bold ${
                    PASTEL_PILLS[idx % PASTEL_PILLS.length]
                  }`}
                >
                  {pill}
                </span>
              ))}
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-extrabold text-[#111827]">
              <Star className="h-2.5 w-2.5 fill-[#FF9900] text-[#FF9900]" />
              {product.rating.toFixed(1)}
              <span className="text-[#6B7280]">({product.reviewCount})</span>
            </span>
          </div>

          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 min-h-[2.25rem] text-xs font-bold leading-snug text-[#111827] hover:text-[#00796B] sm:text-sm"
          >
            {product.title}
          </Link>

          <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#6B7280]">
            {seller ? (
              <Link
                href={`/shop/${getSellerSlug(seller, sellers)}`}
                className="inline-flex min-w-0 items-center gap-1 hover:text-[#1E88E5] hover:underline"
              >
                <span className="truncate">{seller.storeName}</span>
                {seller.isOfficialVerified && (
                  <BadgeCheck
                    aria-label="Official Verified Seller"
                    className="h-3 w-3 shrink-0 text-[#1E88E5]"
                  />
                )}
              </Link>
            ) : (
              <span className="truncate">{appConfig.appName}</span>
            )}
          </div>
        </div>

        {/* Pricing + Green "✦ Save ₹XX" */}
        <div className="mt-2.5 space-y-0.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-black text-[#111827] sm:text-base">
              {formatPrice(effectivePrice)}
            </span>
            {mrp > effectivePrice && (
              <span className="text-[11px] text-[#6B7280] line-through">
                {formatPrice(mrp)}
              </span>
            )}
          </div>
          {savings > 0 && (
            <p className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#00B14F]">
              <Sparkles className="h-2.5 w-2.5" /> Save {formatPrice(savings)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
