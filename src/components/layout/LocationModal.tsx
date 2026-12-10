"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, MapPin, Truck, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function LocationModal() {
  const {
    isLocationModalOpen,
    setLocationModalOpen,
    zones,
    selectedZone,
    selectZone,
    selectZoneByPincode,
    customer,
  } = useStore();

  const [pincodeInput, setPincodeInput] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!isLocationModalOpen) return null;

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincodeInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setFeedback({ ok: false, msg: "Please enter a valid 6-digit pincode." });
      return;
    }
    const matched = selectZoneByPincode(cleaned);
    if (matched) {
      setFeedback({
        ok: true,
        msg: `Serviceable! ${matched.town} (${matched.district}) — ${matched.etaText}`,
      });
      setTimeout(() => {
        setLocationModalOpen(false);
        setFeedback(null);
      }, 650);
    } else {
      setFeedback({
        ok: false,
        msg: `Sorry, pincode ${cleaned} is not serviceable yet. Try 193121, 190001, or 110001.`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              Select Delivery Location
            </h2>
            <p className="text-xs text-[#6B7280]">
              Choose a quick-commerce dark store or standard delivery pincode
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F4F6F8] hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 space-y-5">
          {/* Pincode Form */}
          <form onSubmit={handlePincodeCheck} className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Enter 6-digit Pincode
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincodeInput}
                onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 193121 or 110001"
                className="h-11 flex-1 rounded-xl border border-[#E5E7EB] px-3.5 text-sm font-medium text-[#111827] focus:border-[#0C831F] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0C831F] px-5 text-sm font-bold text-white transition hover:bg-[#096A19]"
              >
                Apply
              </button>
            </div>
            {feedback && (
              <p
                className={`text-xs font-medium ${
                  feedback.ok ? "text-[#0C831F]" : "text-red-600"
                }`}
              >
                {feedback.msg}
              </p>
            )}
          </form>

          {/* Saved Addresses */}
          {customer.addresses.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Saved Addresses
              </p>
              <div className="space-y-2">
                {customer.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      selectZoneByPincode(addr.pincode);
                      setLocationModalOpen(false);
                    }}
                    className="flex w-full items-start gap-3 rounded-xl border border-[#E5E7EB] p-3 text-left transition hover:border-[#0C831F] hover:bg-[#ECFDF5]/40"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0C831F]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#111827]">
                          {addr.type}
                        </span>
                        <span className="rounded bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                          {addr.pincode}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[#6B7280]">
                        {addr.houseFlat}, {addr.streetArea}, {addr.town}, {addr.district}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Serviceable Zones */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Available Delivery Zones
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {zones
                .filter((z) => z.isServiceable)
                .map((zone) => {
                  const active = zone.id === selectedZone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        selectZone(zone.id);
                        setLocationModalOpen(false);
                      }}
                      className={`flex items-start justify-between rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-[#0C831F] bg-[#ECFDF5]"
                          : "border-[#E5E7EB] hover:border-[#0C831F]/60"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[#111827]">
                            {zone.town}
                          </span>
                          <span className="text-xs text-[#6B7280]">{zone.pincode}</span>
                        </div>
                        <p className="text-[11px] text-[#6B7280]">
                          {zone.district}, {zone.state}
                        </p>
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0C831F] border border-[#E5E7EB]">
                          {zone.deliveryType === "quick" ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <Truck className="h-3 w-3 text-[#2874F0]" />
                          )}
                          <span
                            className={
                              zone.deliveryType === "quick"
                                ? "text-[#0C831F]"
                                : "text-[#2874F0]"
                            }
                          >
                            {zone.etaText}
                          </span>
                        </div>
                      </div>
                      {active && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0C831F]" />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
