"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Plus,
  ShieldCheck,
  Smartphone,
  Truck,
  Wallet,
} from "lucide-react";
import { appConfig, formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { Address, PaymentMethod } from "@/types/store";
import {
  createRazorpayOrder,
  launchLiveRazorpay,
  RazorpayCheckoutModal,
} from "@/components/payments/RazorpayCheckoutModal";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    products,
    cartTotals,
    customer,
    zones,
    selectedZone,
    appliedCoupon,
    addAddress,
    placeOrder,
    selectZoneByPincode,
  } = useStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    customer.addresses[0]?.id ?? ""
  );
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
  const [town, setTown] = useState(selectedZone.town);
  const [district, setDistrict] = useState(selectedZone.district);
  const [pincode, setPincode] = useState(selectedZone.pincode);
  const [addrType, setAddrType] = useState<"Home" | "Work" | "Other">("Home");
  const [addrError, setAddrError] = useState<string | null>(null);

  const [deliverySlot, setDeliverySlot] = useState(
    selectedZone.deliveryType === "quick"
      ? `Express ${selectedZone.etaText}`
      : "Standard Tomorrow (10 AM – 6 PM)"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [rzpOrder, setRzpOrder] = useState<{ open: boolean; orderId: string } | null>(null);
  const [rzpLoading, setRzpLoading] = useState(false);

  const activeAddress: Address | undefined = useMemo(() => {
    return (
      customer.addresses.find((a) => a.id === selectedAddressId) ??
      customer.addresses[0]
    );
  }, [customer.addresses, selectedAddressId]);

  if (cartTotals.itemCount === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8">
          <h1 className="text-xl font-extrabold text-[#111827]">
            Your cart is empty
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Add items to your cart before proceeding to checkout.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-[#0C831F] px-6 py-2.5 text-sm font-bold text-white"
          >
            Continue Shopping
          </Link>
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
    if (!houseFlat.trim() || !streetArea.trim() || !town.trim() || !district.trim()) {
      setAddrError("Please complete house/flat, street/area, town, and district.");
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
    setStep(2);
  };

  const finalizeOrder = () => {
    if (!activeAddress) {
      setStep(1);
      return;
    }
    const order = placeOrder({
      address: activeAddress,
      paymentMethod,
      deliverySlot,
    });
    router.push(`/orders/${order.id}?placed=1`);
  };

  const handlePlaceOrder = async () => {
    if (!activeAddress) {
      setStep(1);
      return;
    }
    if (paymentMethod === "COD") {
      finalizeOrder();
      return;
    }
    setRzpLoading(true);
    try {
      const rzp = await createRazorpayOrder({
        amountInRupees: cartTotals.total,
        receipt: `order_${Date.now()}`,
        notes: { customer: activeAddress.fullName, phone: activeAddress.phone },
      });
      if (rzp.mode === "live" || rzp.mode === "live_key_only") {
        const launched = await launchLiveRazorpay({
          keyId: rzp.keyId,
          orderId: rzp.orderId,
          amount: rzp.amount,
          name: appConfig.appName,
          description: `Order Payment (${cartTotals.itemCount} items)`,
          prefillName: activeAddress.fullName,
          prefillPhone: activeAddress.phone,
          prefillEmail: customer.email,
          onSuccess: () => finalizeOrder(),
          onDismiss: () => setRzpOrder(null),
        });
        if (launched) return;
      }
      setRzpOrder({ open: true, orderId: rzp.orderId });
    } finally {
      setRzpLoading(false);
    }
  };

  const totalSavings = cartTotals.productDiscount + cartTotals.couponDiscount;

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-[#111827] sm:text-2xl">
          Checkout
        </h1>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0C831F]">
          <Lock className="h-3.5 w-3.5" /> 100% Safe & Secure
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 3-Step Accordion */}
        <div className="lg:col-span-8 space-y-4">
          {/* STEP 1: Delivery Address */}
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F4F6F8] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2874F0] text-xs font-extrabold text-white">
                  1
                </span>
                <span className="text-sm font-extrabold text-[#111827]">
                  DELIVERY ADDRESS
                </span>
                {step > 1 && activeAddress && (
                  <CheckCircle2 className="h-4 w-4 text-[#0C831F]" />
                )}
              </div>
              {step !== 1 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-bold text-[#2874F0] hover:underline"
                >
                  Change
                </button>
              )}
            </div>

            {step === 1 ? (
              <div className="p-4 space-y-4">
                {customer.addresses.length > 0 && (
                  <div className="space-y-2.5">
                    {customer.addresses.map((addr) => {
                      const chosen = addr.id === selectedAddressId;
                      return (
                        <label
                          key={addr.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                            chosen
                              ? "border-[#0C831F] bg-[#ECFDF5]/40"
                              : "border-[#E5E7EB] hover:border-[#0C831F]/50"
                          }`}
                        >
                          <input
                            type="radio"
                            name="deliveryAddress"
                            checked={chosen}
                            onChange={() => {
                              setSelectedAddressId(addr.id);
                              selectZoneByPincode(addr.pincode);
                            }}
                            className="mt-1 accent-[#0C831F]"
                          />
                          <div className="flex-1 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#111827]">
                                {addr.fullName}
                              </span>
                              <span className="rounded bg-[#F4F6F8] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6B7280]">
                                {addr.type}
                              </span>
                              <span className="font-semibold text-[#111827]">
                                {addr.phone}
                              </span>
                            </div>
                            <p className="mt-1 text-[#4B5563]">
                              {addr.houseFlat}, {addr.streetArea}
                              {addr.landmark ? `, ${addr.landmark}` : ""},{" "}
                              {addr.town}, {addr.district} —{" "}
                              <span className="font-bold">{addr.pincode}</span>
                            </p>
                            {chosen && (
                              <button
                                type="button"
                                onClick={() => setStep(2)}
                                className="mt-3 rounded-xl bg-[#FF9900] px-5 py-2 text-xs font-extrabold text-[#111827] shadow-xs hover:bg-[#F59E0B]"
                              >
                                Deliver Here
                              </button>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowNewAddressForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2874F0] hover:underline"
                >
                  <Plus className="h-4 w-4" />
                  {showNewAddressForm ? "Hide Address Form" : "Add a New Address"}
                </button>

                {showNewAddressForm && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8] p-4 sm:grid-cols-2"
                  >
                    <input
                      type="text"
                      placeholder="Full Name *"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit Mobile Number *"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="Alternate Phone (Optional)"
                      value={altPhone}
                      onChange={(e) => setAltPhone(e.target.value.replace(/\D/g, ""))}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="House / Flat / Building *"
                      value={houseFlat}
                      onChange={(e) => setHouseFlat(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Street / Colony / Area *"
                      value={streetArea}
                      onChange={(e) => setStreetArea(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Landmark (Optional)"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Town / City *"
                      value={town}
                      onChange={(e) => setTown(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="District *"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit Pincode *"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                      className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
                    />
                    <div className="flex items-center gap-2">
                      {(["Home", "Work", "Other"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setAddrType(t)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                            addrType === t
                              ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                              : "border-[#E5E7EB] bg-white text-[#6B7280]"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    {addrError && (
                      <p className="sm:col-span-2 text-xs font-semibold text-red-600">
                        {addrError}
                      </p>
                    )}

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="rounded-xl bg-[#0C831F] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#096A19]"
                      >
                        Save & Deliver Here
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              activeAddress && (
                <div className="px-4 py-3 text-xs text-[#4B5563]">
                  <span className="font-bold text-[#111827]">
                    {activeAddress.fullName}
                  </span>{" "}
                  • {activeAddress.houseFlat}, {activeAddress.streetArea},{" "}
                  {activeAddress.town} — {activeAddress.pincode}
                </div>
              )
            )}
          </div>

          {/* STEP 2: Order Summary & Delivery Slot */}
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F4F6F8] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2874F0] text-xs font-extrabold text-white">
                  2
                </span>
                <span className="text-sm font-extrabold text-[#111827]">
                  ORDER SUMMARY
                </span>
                {step > 2 && <CheckCircle2 className="h-4 w-4 text-[#0C831F]" />}
              </div>
              {step === 3 && (
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-bold text-[#2874F0] hover:underline"
                >
                  Edit
                </button>
              )}
            </div>

            {step === 2 && (
              <div className="p-4 space-y-4">
                <div className="divide-y divide-[#F4F6F8]">
                  {cart.map((item) => {
                    const p = products.find((x) => x.id === item.productId);
                    const v = p?.variants.find((vr) => vr.id === item.variantId);
                    if (!p || !v) return null;
                    return (
                      <div
                        key={`${item.productId}-${item.variantId}`}
                        className="flex items-center gap-3 py-2.5"
                      >
                        <img
                          src={p.images[0]}
                          alt={p.title}
                          className="h-14 w-14 rounded-xl border border-[#E5E7EB] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#111827]">
                            {p.title}
                          </p>
                          <p className="text-xs text-[#6B7280]">
                            {v.label} • Qty: {item.quantity}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-[#111827]">
                          {formatPrice(v.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    Select Delivery Slot
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      selectedZone.deliveryType === "quick"
                        ? `Express ${selectedZone.etaText}`
                        : "Priority Express (Next Day)",
                      "Evening Slot (5 PM – 8 PM)",
                    ].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setDeliverySlot(slot)}
                        className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold ${
                          deliverySlot === slot
                            ? "border-[#0C831F] bg-[#ECFDF5] text-[#0C831F]"
                            : "border-[#E5E7EB] text-[#111827]"
                        }`}
                      >
                        <Truck className="h-4 w-4 shrink-0" />
                        <span>{slot}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-xl bg-[#FF9900] px-6 py-2.5 text-sm font-extrabold text-[#111827] hover:bg-[#F59E0B]"
                >
                  Continue to Payment
                </button>
              </div>
            )}
          </div>

          {/* STEP 3: Payment Options */}
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] bg-[#F4F6F8] px-4 py-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2874F0] text-xs font-extrabold text-white">
                3
              </span>
              <span className="text-sm font-extrabold text-[#111827]">
                PAYMENT OPTIONS
              </span>
            </div>

            {step === 3 && (
              <div className="p-4 space-y-3">
                {[
                  {
                    id: "UPI" as const,
                    label: "UPI (GPay / PhonePe / Paytm)",
                    desc: "Instant verification • Zero extra fee",
                    icon: Smartphone,
                  },
                  {
                    id: "CARD" as const,
                    label: "Credit / Debit Card / NetBanking",
                    desc: "Visa, Mastercard, RuPay (Razorpay / Stripe Ready)",
                    icon: CreditCard,
                  },
                  {
                    id: "COD" as const,
                    label: "Cash on Delivery (COD)",
                    desc: selectedZone.codEnabled
                      ? "Pay via cash or UPI QR at your doorstep"
                      : "Unavailable for this pincode",
                    icon: Wallet,
                    disabled: !selectedZone.codEnabled,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${
                        paymentMethod === opt.id
                          ? "border-[#0C831F] bg-[#ECFDF5]/40"
                          : "border-[#E5E7EB]"
                      } ${opt.disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled={opt.disabled}
                        checked={paymentMethod === opt.id}
                        onChange={() => setPaymentMethod(opt.id)}
                        className="accent-[#0C831F]"
                      />
                      <Icon className="h-5 w-5 text-[#2874F0]" />
                      <div>
                        <p className="text-sm font-bold text-[#111827]">
                          {opt.label}
                        </p>
                        <p className="text-xs text-[#6B7280]">{opt.desc}</p>
                      </div>
                    </label>
                  );
                })}

                <button
                  type="button"
                  disabled={rzpLoading}
                  onClick={() => void handlePlaceOrder()}
                  className="mt-2 w-full rounded-xl bg-[#0C831F] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#096A19] disabled:opacity-60"
                >
                  {rzpLoading
                    ? "Opening Razorpay Checkout..."
                    : paymentMethod === "COD"
                      ? `Place Order (COD) • ${formatPrice(cartTotals.total)}`
                      : `Pay ${formatPrice(cartTotals.total)} via Razorpay`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Sticky Price Details Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
            <h2 className="border-b border-[#E5E7EB] pb-3 text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
              Price Details
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#4B5563]">
                <span>Price ({cartTotals.itemCount} items)</span>
                <span>{formatPrice(cartTotals.mrpTotal)}</span>
              </div>
              {cartTotals.productDiscount > 0 && (
                <div className="flex justify-between text-[#0C831F]">
                  <span>Product Discount</span>
                  <span>−{formatPrice(cartTotals.productDiscount)}</span>
                </div>
              )}
              {cartTotals.couponDiscount > 0 && (
                <div className="flex justify-between text-[#0C831F]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>−{formatPrice(cartTotals.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4B5563]">
                <span>Delivery Charges</span>
                <span>
                  {cartTotals.deliveryFee === 0 ? (
                    <span className="font-bold text-[#0C831F]">FREE</span>
                  ) : (
                    formatPrice(cartTotals.deliveryFee)
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-between border-t border-dashed border-[#E5E7EB] pt-3 text-base font-extrabold text-[#111827]">
              <span>Total Amount</span>
              <span>{formatPrice(cartTotals.total)}</span>
            </div>

            {totalSavings > 0 && (
              <div className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#0C831F]">
                You will save {formatPrice(totalSavings)} on this order!
              </div>
            )}

            <div className="flex items-center gap-2 pt-2 text-[11px] text-[#6B7280]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0C831F]" />
              <span>
                Safe & Secure Payments. Easy returns on eligible items.
              </span>
            </div>
          </div>
        </aside>
      </div>
      <RazorpayCheckoutModal
        open={Boolean(rzpOrder?.open)}
        amountInRupees={cartTotals.total}
        orderId={rzpOrder?.orderId || ""}
        title={appConfig.appName}
        description={`Order Payment (${cartTotals.itemCount} items)`}
        prefillName={activeAddress?.fullName}
        prefillPhone={activeAddress?.phone}
        prefillEmail={customer.email}
        onSuccess={() => {
          setRzpOrder(null);
          finalizeOrder();
        }}
        onClose={() => setRzpOrder(null)}
      />
    </div>
  );
}
