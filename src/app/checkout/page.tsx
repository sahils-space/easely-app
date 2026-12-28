"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  Home,
  Minus,
  Plus,
  Receipt,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { formatDeliveryReasonLabel } from "@/lib/deliveryFee";
import { evaluateCodEligibility } from "@/lib/codRules";
import { useStore } from "@/context/StoreContext";
import { Address, PaymentMethod } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";
import {
  createRazorpayOrder,
  launchLiveRazorpay,
} from "@/components/payments/RazorpayCheckoutModal";

const RazorpayCheckoutModal = dynamic(
  () =>
    import("@/components/payments/RazorpayCheckoutModal").then(
      (m) => m.RazorpayCheckoutModal
    ),
  { ssr: false }
);

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    products,
    visibleProducts,
    sellers,
    cartTotals,
    calculateDeliveryForPincode,
    platformSettings,
    customer,
    zones,
    selectedZone,
    appliedCoupon,
    addAddress,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    selectZoneByPincode,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    customer.addresses[0]?.id ?? ""
  );
  const [addressDrawerOpen, setAddressDrawerOpen] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(
    customer.addresses.length === 0
  );

  // Structured Address Form State
  const [fullName, setFullName] = useState(customer.name || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [altPhone, setAltPhone] = useState("");
  const [houseFlat, setHouseFlat] = useState("");
  const [streetArea, setStreetArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [town, setTown] = useState("");
  const [district, setDistrict] = useState("");
  const [pincode, setPincode] = useState("");
  const [addrType, setAddrType] = useState<"Home" | "Work" | "Other">("Home");
  const [addrError, setAddrError] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const [deliverySlot] = useState("Standard Dispatch");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [rzpOrder, setRzpOrder] = useState<{ open: boolean; orderId: string } | null>(
    null
  );
  const [rzpLoading, setRzpLoading] = useState(false);
  const [verifyingPaymentMsg, setVerifyingPaymentMsg] = useState<string | null>(null);
  const [pendingConfirmInfo, setPendingConfirmInfo] = useState<{
    orderId: string;
    paymentId?: string;
  } | null>(null);
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const activeAddress: Address | undefined = useMemo(() => {
    return (
      customer.addresses.find((a) => a.id === selectedAddressId) ??
      customer.addresses[0]
    );
  }, [customer.addresses, selectedAddressId]);

  const cartLines = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.id === item.variantId);
        if (!product || !variant) return null;
        return { item, product, variant };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cart, products]);

  const pausedCartItems = useMemo(() => {
    const sellerMap = new Map(sellers.map((s) => [s.id, s]));
    return cartLines.filter(({ product }) => {
      const s = sellerMap.get(product.sellerId);
      return Boolean(s && (s.isPaused || s.status !== "active"));
    });
  }, [cartLines, sellers]);

  const crossSellProducts = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.productId));
    return visibleProducts.filter((p) => !inCartIds.has(p.id)).slice(0, 8);
  }, [visibleProducts, cart]);

  const handleApplyCouponServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) {
      setCouponFeedback({ ok: false, msg: "Enter a coupon code." });
      return;
    }
    setValidatingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: clean,
          items: cartLines.map(({ item, product, variant }) => ({
            sellerId: product.sellerId,
            categorySlug: product.categorySlug,
            price: variant.price,
            quantity: item.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
      };
      if (!data.ok) {
        setCouponFeedback({
          ok: false,
          msg: data.message || "Coupon is not valid for this cart.",
        });
        return;
      }
      const localRes = applyCoupon(clean);
      setCouponFeedback({
        ok: localRes.ok,
        msg: data.message || localRes.message,
      });
      if (localRes.ok) setCouponCodeInput("");
    } catch {
      setCouponFeedback({ ok: false, msg: "Could not validate coupon." });
    } finally {
      setValidatingCoupon(false);
    }
  };

  if (cartTotals.itemCount === 0) {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <header className="border-b border-[#F3F4F6] bg-white px-4 py-3.5">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-base font-extrabold text-[#111827]">Checkout</h1>
          </div>
        </header>
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-2xl border border-[#F3F4F6] bg-white p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-extrabold text-[#111827]">
              Your cart is empty
            </h2>
            <p className="text-xs text-[#6B7280]">
              Add items to your cart before proceeding to checkout.
            </p>
            <Link
              href="/categories"
              className="inline-block rounded-xl bg-[#00B14F] px-6 py-2.5 text-xs font-extrabold text-white"
            >
              Browse Products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    if (!fullName.trim() || !/^\d{10}$/.test(phone.trim())) {
      setAddrError("Enter a valid full name and 10-digit mobile number.");
      return;
    }
    if (
      !houseFlat.trim() ||
      !streetArea.trim() ||
      !town.trim() ||
      !district.trim()
    ) {
      setAddrError(
        "Please complete house/flat, street/area, town, and district."
      );
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setAddrError("Enter a valid 6-digit pincode.");
      return;
    }
    const matchedZone = zones.find(
      (z) => z.pincode === pincode.trim() && z.isServiceable
    );
    if (
      matchedZone &&
      matchedZone.district.toLowerCase() !== district.trim().toLowerCase()
    ) {
      setAddrError(
        `Pincode ${pincode} belongs to ${matchedZone.district} district. Please verify district.`
      );
      return;
    }

    const created = addAddress({
      fullName: fullName.trim(),
      phone: phone.trim(),
      altPhone: altPhone.trim() || undefined,
      houseFlat: houseFlat.trim(),
      streetArea: streetArea.trim(),
      landmark: landmark.trim() || undefined,
      town: town.trim(),
      district: district.trim(),
      pincode: pincode.trim(),
      type: addrType,
    });
    selectZoneByPincode(created.pincode);
    setSelectedAddressId(created.id);
    setShowNewAddressForm(false);
    setAddressDrawerOpen(false);
  };

  const effectivePincode = showNewAddressForm
    ? pincode.trim() || activeAddress?.pincode || ""
    : activeAddress?.pincode || pincode.trim() || "";
  const liveDelivery = calculateDeliveryForPincode(effectivePincode);
  const baseTotal = Math.max(
    0,
    cartTotals.subtotal - cartTotals.couponDiscount + liveDelivery.fee
  );
  const codCheck = evaluateCodEligibility({
    pincode: effectivePincode,
    orderTotal: baseTotal,
    rules: platformSettings.codRules,
  });
  const effectivePaymentMethod: PaymentMethod =
    !codCheck.eligible && paymentMethod === "COD" ? "UPI" : paymentMethod;
  const codFee =
    effectivePaymentMethod === "COD" && codCheck.eligible
      ? codCheck.handlingFee
      : 0;
  const liveTotal = baseTotal + codFee;

  const freeDeliveryProgressPct =
    liveDelivery.fee === 0 || liveDelivery.amountToFreeDelivery === 0
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((liveDelivery.freeAbove + 1 - liveDelivery.amountToFreeDelivery) /
                (liveDelivery.freeAbove + 1)) *
                100
            )
          )
        );

  const finalizeOrder = (addressOverride?: Address) => {
    const resolvedAddress = addressOverride ?? activeAddress;
    if (!resolvedAddress) {
      setAddressDrawerOpen(true);
      setShowNewAddressForm(true);
      setOrderError("Please enter and save your delivery address above.");
      document
        .getElementById("checkout-address-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const order = placeOrder({
      address: resolvedAddress,
      paymentMethod: effectivePaymentMethod,
      deliverySlot,
    });
    router.push(`/orders/${order.id}?placed=1`);
  };

  const handlePlaceOrder = async () => {
    setOrderError(null);
    let resolvedAddress = activeAddress;

    if (!resolvedAddress) {
      const cleanPhone = phone.trim().replace(/\D/g, "").slice(-10);
      const cleanPin = pincode.trim();
      const hasValidInlineForm =
        fullName.trim().length > 0 &&
        /^\d{10}$/.test(cleanPhone) &&
        houseFlat.trim().length > 0 &&
        streetArea.trim().length > 0 &&
        town.trim().length > 0 &&
        district.trim().length > 0 &&
        /^\d{6}$/.test(cleanPin);

      if (hasValidInlineForm) {
        resolvedAddress = addAddress({
          fullName: fullName.trim(),
          phone: cleanPhone,
          altPhone: altPhone.trim() || undefined,
          houseFlat: houseFlat.trim(),
          streetArea: streetArea.trim(),
          landmark: landmark.trim() || undefined,
          town: town.trim(),
          district: district.trim(),
          pincode: cleanPin,
          type: addrType,
        });
        selectZoneByPincode(resolvedAddress.pincode);
        setSelectedAddressId(resolvedAddress.id);
        setShowNewAddressForm(false);
        setAddressDrawerOpen(false);
      } else {
        setAddressDrawerOpen(true);
        setShowNewAddressForm(true);
        setAddrError(
          "Please fill in your name, 10-digit phone, house/street, town, district, and 6-digit pincode."
        );
        setOrderError("Please complete and save your delivery address above.");
        document
          .getElementById("checkout-address-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    if (effectivePaymentMethod === "COD") {
      finalizeOrder(resolvedAddress);
      return;
    }
    setRzpLoading(true);
    setVerifyingPaymentMsg(null);
    setPendingConfirmInfo(null);
    try {
      const rzp = await createRazorpayOrder({
        amountInRupees: liveTotal,
        receipt: `order_${Date.now()}`,
        notes: {
          customer: resolvedAddress.fullName,
          phone: resolvedAddress.phone,
        },
      });
      if (rzp.mode === "live" || rzp.mode === "live_key_only") {
        // 1. Pre-save order in database as "Pending Payment" BEFORE opening Razorpay
        const pendingOrder = placeOrder({
          address: resolvedAddress,
          paymentMethod: effectivePaymentMethod,
          deliverySlot,
          gatewayOrderId: rzp.orderId || undefined,
          precreatePendingPayment: true,
        });

        const launched = await launchLiveRazorpay({
          keyId: rzp.keyId,
          orderId: rzp.orderId,
          easelyOrderId: pendingOrder.id,
          amount: rzp.amount,
          name: appConfig.appName,
          description: `Order Payment (${cartTotals.itemCount} items)`,
          prefillName: resolvedAddress.fullName,
          prefillPhone: resolvedAddress.phone,
          prefillEmail: customer.email,
          onVerifying: () => {
            setVerifyingPaymentMsg("Verifying your payment...");
          },
          onPendingConfirmation: async ({ orderId: oid, paymentId }) => {
            const targetId = oid || pendingOrder.id;
            setVerifyingPaymentMsg("Payment received — confirming your order...");
            // Poll briefly in case the server webhook marks it Paid within a few seconds
            for (let i = 0; i < 4; i++) {
              await new Promise((r) => setTimeout(r, 1500));
              try {
                const check = await fetch(`/api/orders?id=${encodeURIComponent(targetId)}`, {
                  cache: "no-store",
                });
                if (check.ok) {
                  const data = (await check.json()) as { paymentStatus?: string };
                  if (data.paymentStatus === "Paid") {
                    clearCart();
                    setVerifyingPaymentMsg(null);
                    router.push(`/orders/${targetId}?placed=1`);
                    return;
                  }
                }
              } catch {
                // continue polling
              }
            }
            setVerifyingPaymentMsg(null);
            setPendingConfirmInfo({ orderId: targetId, paymentId });
          },
          onSuccess: () => {
            clearCart();
            setVerifyingPaymentMsg(null);
            router.push(`/orders/${pendingOrder.id}?placed=1`);
          },
          onDismiss: () => {
            setVerifyingPaymentMsg(null);
            setRzpOrder(null);
          },
        });
        if (launched) return;
      }
      setRzpOrder({ open: true, orderId: rzp.orderId });
    } catch {
      setOrderError(
        "Unable to start online payment right now. Please try again or use Cash on Delivery."
      );
    } finally {
      setRzpLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-52">
      {/* Clean White Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#F3F4F6] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link
            href="/"
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#111827] hover:bg-[#E5E7EB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E88E5]">
            <Receipt className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-base font-extrabold leading-tight text-[#111827]">
              Checkout
            </h1>
            <p className="text-[11px] font-medium text-[#6B7280]">
              Review items, delivery notes &amp; pay
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-6">
        {/* Delivering To Card */}
        <button
          type="button"
          onClick={() => setAddressDrawerOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#F3F4F6] bg-white p-4 text-left shadow-xs hover:border-[#00B14F]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E88E5]">
              <Home className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#6B7280]">
                Delivering to
              </p>
              {activeAddress ? (
                <>
                  <p className="text-sm font-extrabold text-[#111827]">
                    {activeAddress.type} • {activeAddress.fullName}
                  </p>
                  <p className="truncate text-xs text-[#6B7280]">
                    {activeAddress.houseFlat}, {activeAddress.streetArea},{" "}
                    {activeAddress.town} {activeAddress.pincode}
                  </p>
                </>
              ) : (
                <p className="text-sm font-extrabold text-[#1E88E5]">
                  + Add delivery address to continue
                </p>
              )}
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#6B7280]" />
        </button>

        {/* Address Selector / New Address Form */}
        {(addressDrawerOpen || !activeAddress) && (
          <div
            id="checkout-address-section"
            className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs space-y-3 text-xs"
          >
            {customer.addresses.length > 0 && (
              <div className="space-y-2">
                <p className="font-extrabold text-[#111827]">Saved Addresses</p>
                {customer.addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 ${
                      activeAddress?.id === addr.id
                        ? "border-[#00B14F] bg-[#E6F9EE]/40"
                        : "border-[#E5E7EB]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="checkoutAddress"
                      checked={activeAddress?.id === addr.id}
                      onChange={() => {
                        setSelectedAddressId(addr.id);
                        selectZoneByPincode(addr.pincode);
                        setAddressDrawerOpen(false);
                        setShowNewAddressForm(false);
                      }}
                      className="mt-0.5 accent-[#00B14F]"
                    />
                    <div>
                      <p className="font-extrabold text-[#111827]">
                        {addr.fullName} ({addr.type}) • {addr.phone}
                      </p>
                      <p className="text-[#6B7280]">
                        {addr.houseFlat}, {addr.streetArea}, {addr.town},{" "}
                        {addr.district} — {addr.pincode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowNewAddressForm((v) => !v)}
              className="inline-flex items-center gap-1 font-extrabold text-[#00796B]"
            >
              <Plus className="h-3.5 w-3.5" /> Add New Delivery Address
            </button>

            {showNewAddressForm && (
              <form onSubmit={handleSaveAddress} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
                {addrError && (
                  <p className="sm:col-span-2 rounded-xl bg-red-50 px-3 py-2 font-bold text-red-600">
                    {addrError}
                  </p>
                )}
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="10-Digit Mobile *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="text"
                  placeholder="House / Flat No. *"
                  value={houseFlat}
                  onChange={(e) => setHouseFlat(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="text"
                  placeholder="Street / Locality *"
                  value={streetArea}
                  onChange={(e) => setStreetArea(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="text"
                  placeholder="Town / City *"
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="text"
                  placeholder="District *"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="6-Digit Pincode *"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
                />
                <div className="flex items-center gap-2">
                  {(["Home", "Work", "Other"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAddrType(t)}
                      className={`h-10 flex-1 rounded-xl border font-bold ${
                        addrType === t
                          ? "border-[#00B14F] bg-[#E6F9EE] text-[#00796B]"
                          : "border-[#E5E7EB] text-[#6B7280]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="sm:col-span-2 h-10 rounded-xl bg-[#00B14F] font-extrabold text-white"
                >
                  Save &amp; Deliver Here
                </button>
              </form>
            )}
          </div>
        )}

        {/* Grouped Cart Card */}
        <section className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F9EE] text-[#00B14F]">
                <Store className="h-4 w-4" />
              </span>
              <div>
                <p className="flex items-center gap-1 text-xs font-extrabold text-[#111827]">
                  <Zap className="h-3.5 w-3.5 text-[#00B14F]" /> Fast Dispatch ·
                  Quick Order Processing
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  {cartTotals.itemCount} item{cartTotals.itemCount === 1 ? "" : "s"} in
                  your bag
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50/70 px-3 py-1 text-[11px] font-extrabold text-red-600 hover:bg-red-100"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          </div>

          {/* Item Rows */}
          <div className="divide-y divide-[#F3F4F6]">
            {cartLines.map(({ item, product, variant }) => (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="h-14 w-14 rounded-full border border-[#F3F4F6] object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${product.title}`}
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-xs hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#111827] sm:text-sm">
                      {product.title}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">{variant.label}</p>
                    <Link
                      href={`/product/${product.slug}`}
                      className="mt-0.5 inline-flex items-center text-[11px] font-bold text-[#00796B] hover:underline"
                    >
                      Customise / Variant &gt;
                    </Link>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <div className="flex h-7 items-center rounded-lg border border-[#00B14F] bg-[#E6F9EE]/50 px-1 text-[#00796B]">
                    <button
                      type="button"
                      aria-label="Decrease"
                      onClick={() =>
                        updateCartQty(
                          item.productId,
                          item.variantId,
                          item.quantity - 1
                        )
                      }
                      className="flex h-5 w-5 items-center justify-center rounded hover:bg-[#00B14F]/15"
                    >
                      {item.quantity <= 1 ? (
                        <Trash2 className="h-3 w-3 text-red-500" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                    </button>
                    <span className="min-w-[20px] text-center text-xs font-extrabold text-[#111827]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase"
                      onClick={() =>
                        updateCartQty(
                          item.productId,
                          item.variantId,
                          item.quantity + 1
                        )
                      }
                      className="flex h-5 w-5 items-center justify-center rounded bg-[#00B14F] text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="text-xs font-black text-[#111827] sm:text-sm">
                    {formatPrice(variant.price * item.quantity)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#F3F4F6] pt-2.5 text-center">
            <Link
              href="/categories"
              className="text-xs font-extrabold text-[#00796B] hover:underline"
            >
              + Add more items
            </Link>
          </div>
        </section>

        {/* Apply Store Coupon (Server Validated) */}
        <section className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs text-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111827]">
              <Tag className="h-4 w-4 text-[#00B14F]" /> Apply Coupon
            </span>
            {appliedCoupon && (
              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  setCouponFeedback(null);
                }}
                className="font-bold text-red-600 hover:underline"
              >
                Remove ({appliedCoupon.code})
              </button>
            )}
          </div>
          <form onSubmit={handleApplyCouponServer} className="flex gap-2">
            <input
              type="text"
              value={couponCodeInput}
              onChange={(e) =>
                setCouponCodeInput(
                  e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                )
              }
              placeholder="Enter store coupon code"
              className="h-9 flex-1 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 font-extrabold uppercase focus:border-[#00796B] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={validatingCoupon}
              className="h-9 rounded-xl bg-[#00796B] px-4 font-extrabold text-white hover:bg-[#00695C] disabled:opacity-60"
            >
              {validatingCoupon ? "Checking..." : "Apply"}
            </button>
          </form>
          {couponFeedback && (
            <p
              className={`font-bold ${
                couponFeedback.ok ? "text-[#00B14F]" : "text-red-600"
              }`}
            >
              {couponFeedback.msg}
            </p>
          )}
        </section>

        {/* Live Free-Delivery Progress Bar */}
        <section className="rounded-2xl border border-[#F3F4F6] bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#111827]">
              {liveDelivery.fee === 0 ? (
                <span className="text-[#00B14F]">
                  You&apos;ve unlocked FREE Delivery!
                </span>
              ) : (
                <>
                  Add{" "}
                  <span className="font-extrabold text-[#00B14F]">
                    {formatPrice(liveDelivery.amountToFreeDelivery)}
                  </span>{" "}
                  more for FREE Delivery
                </>
              )}
            </span>
            <span className="text-[11px] font-bold text-[#6B7280]">
              {freeDeliveryProgressPct}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className="h-full rounded-full bg-[#00B14F] transition-all duration-300"
              style={{ width: `${freeDeliveryProgressPct}%` }}
            />
          </div>
        </section>

        {/* Bill Summary */}
        <section className="rounded-2xl border border-[#F3F4F6] bg-white p-4 shadow-xs text-xs space-y-1.5">
          <div className="flex justify-between text-[#6B7280]">
            <span>Item Total</span>
            <span className="font-bold text-[#111827]">
              {formatPrice(cartTotals.subtotal)}
            </span>
          </div>
          {cartTotals.couponDiscount > 0 && (
            <div className="flex justify-between text-[#00B14F]">
              <span>Coupon ({appliedCoupon?.code})</span>
              <span className="font-bold">
                −{formatPrice(cartTotals.couponDiscount)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#6B7280]">
            <span>Delivery Fee</span>
            <span
              className={`font-bold ${
                liveDelivery.fee === 0 ? "text-[#00B14F]" : "text-[#111827]"
              }`}
            >
              {liveDelivery.fee === 0
                ? formatDeliveryReasonLabel(liveDelivery.reason)
                : formatPrice(liveDelivery.fee)}
            </span>
          </div>
          {liveDelivery.fee > 0 && liveDelivery.amountToFreeDelivery > 0 && (
            <p className="rounded-lg bg-[#E6F9EE] px-2.5 py-1.5 text-[11px] font-bold text-[#00796B]">
              Add {formatPrice(liveDelivery.amountToFreeDelivery)} more for FREE
              delivery (above {formatPrice(liveDelivery.freeAbove)}) — or FREE for
              pincode 193121
            </p>
          )}
          {codFee > 0 && (
            <div className="flex justify-between text-[#6B7280]">
              <span>COD Handling Fee</span>
              <span className="font-bold text-[#111827]">
                {formatPrice(codFee)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#F3F4F6] pt-2 text-sm font-black text-[#111827]">
            <span>To Pay</span>
            <span>{formatPrice(liveTotal)}</span>
          </div>
        </section>

        {/* Cross-Sell Rail */}
        {crossSellProducts.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1 text-sm font-extrabold text-[#111827]">
                You may also like <Sparkles className="h-3.5 w-3.5 text-[#00B14F]" />
              </h2>
              <Link
                href="/categories"
                className="rounded-full bg-[#E6F9EE] px-3 py-1 text-[11px] font-extrabold text-[#00796B]"
              >
                View All
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {crossSellProducts.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom Payment Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#E5E7EB] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {/* Side-by-side Payment Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!codCheck.eligible}
              onClick={() => codCheck.eligible && setPaymentMethod("COD")}
              className={`flex items-center gap-2.5 rounded-2xl border-2 p-2.5 text-left transition ${
                !codCheck.eligible
                  ? "cursor-not-allowed border-[#E5E7EB] bg-gray-100 opacity-65"
                  : effectivePaymentMethod === "COD"
                    ? "border-[#FF9900] bg-[#FFF3E0]/50"
                    : "border-[#F3F4F6] bg-[#F7F8FA]"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#D97706] shadow-xs">
                <Wallet className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#111827]">
                  Cash on Delivery
                </p>
                <p className="truncate text-[10px] text-[#6B7280]">
                  {!codCheck.eligible
                    ? codCheck.reason
                    : codCheck.handlingFee > 0
                      ? `+ ${formatPrice(codCheck.handlingFee)} COD fee`
                      : "Pay at your door"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("UPI")}
              className={`flex items-center gap-2.5 rounded-2xl border-2 p-2.5 text-left transition ${
                effectivePaymentMethod !== "COD"
                  ? "border-[#00B14F] bg-[#E6F9EE]/50"
                  : "border-[#F3F4F6] bg-[#F7F8FA]"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#00796B] shadow-xs">
                <CreditCard className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#111827]">
                  Pay Online
                </p>
                <p className="truncate text-[10px] text-[#6B7280]">
                  UPI / card / wallet
                </p>
              </div>
            </button>
          </div>

          {verifyingPaymentMsg && (
            <div className="rounded-xl bg-[#E6F9EE] px-3 py-2 text-[11px] font-bold text-[#00796B]">
              {verifyingPaymentMsg}
            </div>
          )}

          {pendingConfirmInfo && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
              Payment received — confirming your order (Order ID:{" "}
              {pendingConfirmInfo.orderId}
              {pendingConfirmInfo.paymentId
                ? ` • Ref: ${pendingConfirmInfo.paymentId}`
                : ""}
              ). Please do NOT pay again; check My Orders shortly.
            </div>
          )}

          {orderError && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-bold text-red-600">
              {orderError}
            </div>
          )}

          {pausedCartItems.length > 0 && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-bold text-red-600">
              Some items in your cart are from a temporarily paused store. Remove
              them to place your order.
            </div>
          )}

          {effectivePaymentMethod === "COD" && pausedCartItems.length === 0 && (
            <div className="rounded-xl bg-[#EAF2FF] px-3 py-2 text-[11px] font-bold text-[#1E88E5]">
              Please keep {formatPrice(liveTotal)} ready at delivery. Your
              order will be Cash on Delivery.
            </div>
          )}

          <button
            type="button"
            disabled={rzpLoading || pausedCartItems.length > 0}
            onClick={() => void handlePlaceOrder()}
            className="flex h-11 w-full items-center justify-center rounded-2xl bg-[#00796B] text-sm font-extrabold text-white shadow-md transition hover:bg-[#00695C] disabled:opacity-60"
          >
            {rzpLoading
              ? "Opening Payment..."
              : `Place order • ${formatPrice(liveTotal)}`}
          </button>
        </div>
      </div>

      {rzpOrder && (
        <RazorpayCheckoutModal
          open={rzpOrder.open}
          orderId={rzpOrder.orderId}
          amountInRupees={liveTotal}
          title={appConfig.appName}
          description={`Order Payment (${cartTotals.itemCount} items)`}
          prefillName={activeAddress?.fullName ?? customer.name}
          prefillPhone={activeAddress?.phone ?? customer.phone}
          prefillEmail={customer.email}
          onClose={() => setRzpOrder(null)}
          onSuccess={() => {
            setRzpOrder(null);
            finalizeOrder();
          }}
        />
      )}
    </div>
  );
}
