"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function CartDrawer() {
  const router = useRouter();
  const {
    isCartOpen,
    setCartOpen,
    cart,
    products,
    cartTotals,
    selectedZone,
    appliedCoupon,
    coupons,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  if (!isCartOpen) return null;

  const progressPct =
    cartTotals.deliveryFee === 0 || cartTotals.amountToFreeDelivery === 0
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((cartTotals.freeDeliveryThreshold + 1 - cartTotals.amountToFreeDelivery) /
                (cartTotals.freeDeliveryThreshold + 1)) *
                100
            )
          )
        );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCartOpen(false);
      }}
    >
      <div
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchMove={(e) => {
          if (touchStartXRef.current === null) return;
          const dx = (e.touches[0]?.clientX ?? 0) - touchStartXRef.current;
          if (dx > 0) setDragOffsetX(dx);
        }}
        onTouchEnd={() => {
          if (dragOffsetX > 90) {
            setCartOpen(false);
          }
          setDragOffsetX(0);
          touchStartXRef.current = null;
        }}
        style={{
          transform: dragOffsetX > 0 ? `translateX(${dragOffsetX}px)` : undefined,
        }}
        className="animate-slide-up flex h-full w-full max-w-md flex-col bg-[#F4F6F8] shadow-2xl transition-transform duration-150"
        role="dialog"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-[#111827]">
              My Cart ({cartTotals.itemCount})
            </h2>
            <p className="flex items-center gap-1 text-xs font-medium text-[#0C831F]">
              <Clock className="h-3.5 w-3.5" />
              Fast Dispatch · Pan-India &amp; J&amp;K
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F4F6F8] hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        {cartTotals.itemCount > 0 && (
          <div className="border-b border-[#E5E7EB] bg-white px-4 py-2.5">
            <p className="text-xs font-semibold text-[#111827]">
              {cartTotals.deliveryFee === 0 || cartTotals.amountToFreeDelivery === 0 ? (
                <span className="text-[#00B14F] font-extrabold">
                  You&apos;ve unlocked FREE Delivery!
                </span>
              ) : (
                <>
                  Add{" "}
                  <span className="font-bold text-[#00B14F]">
                    {formatPrice(cartTotals.amountToFreeDelivery)}
                  </span>{" "}
                  more for FREE Delivery
                </>
              )}
            </p>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className="h-full rounded-full bg-[#00B14F] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartTotals.itemCount === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#ECFDF5] text-[#0C831F]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-[#111827]">
                Your cart is empty
              </h3>
              <p className="mt-1 text-xs text-[#6B7280]">
                Add fresh groceries or trending deals to get started.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  router.push("/categories");
                }}
                className="mt-4 rounded-xl bg-[#0C831F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#096A19]"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <>
              {/* Line Items */}
              <div className="divide-y divide-[#F4F6F8] rounded-2xl border border-[#E5E7EB] bg-white">
                {cart.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  const variant = product?.variants.find((v) => v.id === item.variantId);
                  if (!product || !variant) return null;

                  return (
                    <div
                      key={`${item.productId}-${item.variantId}`}
                      className="flex gap-3 p-3"
                    >
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F6F8]"
                      >
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="line-clamp-1 text-sm font-semibold text-[#111827] hover:text-[#2874F0]"
                        >
                          {product.title}
                        </Link>
                        <p className="text-xs text-[#6B7280]">{variant.label}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-bold text-[#111827]">
                              {formatPrice(variant.price * item.quantity)}
                            </span>
                            {variant.mrp > variant.price && (
                              <span className="text-xs text-[#6B7280] line-through">
                                {formatPrice(variant.mrp * item.quantity)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.id, variant.id)}
                              aria-label="Remove item"
                              className="rounded-lg p-1 text-[#6B7280] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                            <div className="flex items-center rounded-lg bg-[#0C831F] text-white">
                              <button
                                type="button"
                                aria-label={`Decrease ${product.title} quantity`}
                                onClick={() =>
                                  updateCartQty(product.id, variant.id, item.quantity - 1)
                                }
                                className="px-2 py-1 hover:bg-[#096A19] rounded-l-lg"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-6 text-center text-xs font-bold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${product.title} quantity`}
                                onClick={() =>
                                  updateCartQty(product.id, variant.id, item.quantity + 1)
                                }
                                className="px-2 py-1 hover:bg-[#096A19] rounded-r-lg"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon Box */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                  <Tag className="h-3.5 w-3.5 text-[#0C831F]" />
                  Apply Promo Code
                </div>
                {appliedCoupon ? (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-[#0C831F]/30 bg-[#ECFDF5] px-3 py-2">
                    <div>
                      <span className="text-xs font-extrabold text-[#0C831F]">
                        {appliedCoupon.code}
                      </span>
                      <p className="text-[11px] text-[#0C831F]">
                        {cartTotals.couponDiscount > 0
                          ? `Saving ${formatPrice(cartTotals.couponDiscount)}!`
                          : `Add ${formatPrice(appliedCoupon.minOrder - cartTotals.subtotal)} more to unlock`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponMsg(null);
                      }}
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter coupon code"
                      className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-semibold uppercase text-[#111827] focus:border-[#0C831F] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#111827] px-3.5 text-xs font-bold text-white hover:bg-black"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponMsg && (
                  <p
                    className={`mt-1.5 text-[11px] font-medium ${
                      couponMsg.ok ? "text-[#0C831F]" : "text-red-600"
                    }`}
                  >
                    {couponMsg.text}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {coupons
                    .filter((c) => c.isActive)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          const res = applyCoupon(c.code);
                          setCouponMsg({ ok: res.ok, text: res.message });
                        }}
                        className="rounded-md border border-dashed border-[#0C831F]/50 bg-[#ECFDF5]/60 px-2 py-0.5 text-[10px] font-bold text-[#0C831F] hover:bg-[#ECFDF5]"
                      >
                        {c.code}
                      </button>
                    ))}
                </div>
              </div>

              {/* Bill Summary */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 space-y-1.5 text-xs">
                <p className="font-bold text-[#111827] mb-1">Bill Details</p>
                <div className="flex justify-between text-[#6B7280]">
                  <span>Items Total</span>
                  <span>{formatPrice(cartTotals.subtotal)}</span>
                </div>
                {cartTotals.productDiscount > 0 && (
                  <div className="flex justify-between text-[#0C831F]">
                    <span>Product Savings</span>
                    <span>−{formatPrice(cartTotals.productDiscount)}</span>
                  </div>
                )}
                {cartTotals.couponDiscount > 0 && (
                  <div className="flex justify-between text-[#0C831F]">
                    <span>Coupon ({appliedCoupon?.code})</span>
                    <span>−{formatPrice(cartTotals.couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#6B7280]">
                  <span>Delivery Fee</span>
                  <span>
                    {cartTotals.deliveryFee === 0 ? (
                      <span className="font-semibold text-[#0C831F]">FREE</span>
                    ) : (
                      formatPrice(cartTotals.deliveryFee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-sm font-extrabold text-[#111827]">
                  <span>Grand Total</span>
                  <span>{formatPrice(cartTotals.total)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        {cartTotals.itemCount > 0 && (
          <div className="border-t border-[#E5E7EB] bg-white p-4">
            {!cartTotals.meetsMinOrder && (
              <p className="mb-2 text-center text-xs font-semibold text-amber-700">
                Minimum order amount is {formatPrice(appConfig.minOrderAmount)}
              </p>
            )}
            <button
              type="button"
              disabled={!cartTotals.meetsMinOrder}
              onClick={() => {
                setCartOpen(false);
                router.push("/checkout");
              }}
              className="flex w-full items-center justify-between rounded-xl bg-[#0C831F] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#096A19] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {formatPrice(cartTotals.total)} • TOTAL
              </span>
              <span className="flex items-center gap-1">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
