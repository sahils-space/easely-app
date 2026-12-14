"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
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

  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  if (!isLocationModalOpen) return null;

  const handleSearchOrPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (/^\d{6}$/.test(cleaned)) {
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
        return;
      }
      setFeedback({
        ok: false,
        msg: `Pincode ${cleaned} is not serviceable yet. Try 193121, 190001, or 110001.`,
      });
      return;
    }

    const q = cleaned.toLowerCase();
    const matchedZone = zones.find(
      (z) =>
        z.isServiceable &&
        (z.town.toLowerCase().includes(q) ||
          z.district.toLowerCase().includes(q) ||
          z.pincode.includes(q))
    );
    if (matchedZone) {
      selectZone(matchedZone.id);
      setFeedback({
        ok: true,
        msg: `Location set to ${matchedZone.town} (${matchedZone.pincode})`,
      });
      setTimeout(() => {
        setLocationModalOpen(false);
        setFeedback(null);
      }, 650);
    } else {
      setFeedback({
        ok: false,
        msg: "No matching area found. Try entering a 6-digit pincode (e.g. 193121).",
      });
    }
  };

  const handleUseCurrentLocation = () => {
    const firstQuick = zones.find((z) => z.isServiceable) ?? zones[0];
    if (firstQuick) {
      selectZone(firstQuick.id);
      setFeedback({
        ok: true,
        msg: `Detected: ${firstQuick.town}, ${firstQuick.district} (${firstQuick.pincode})`,
      });
      setTimeout(() => {
        setLocationModalOpen(false);
        setFeedback(null);
      }, 650);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F7F8FA] shadow-2xl sm:rounded-3xl">
        {/* Top Bar: Light-grey rounded-square "<" back button, Search input, Pale-cyan square Search button */}
        <div className="border-b border-[#F3F4F6] bg-white p-4">
          <form onSubmit={handleSearchOrPincode} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocationModalOpen(false)}
              aria-label="Close Location Picker"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F4F6] text-[#111827] hover:bg-[#E5E7EB]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Area, building, landmark or pincode..."
              className="h-10 flex-1 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3.5 text-xs font-semibold text-[#111827] placeholder-[#6B7280] focus:border-[#00796B] focus:bg-white focus:outline-none sm:text-sm"
            />

            <button
              type="submit"
              aria-label="Search Location"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E0F7FA] text-[#00796B] hover:bg-[#B2EBF2]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {feedback && (
            <div
              className={`mt-2.5 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                feedback.ok
                  ? "bg-[#E6F9EE] text-[#00796B]"
                  : "bg-red-50 text-red-600"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Pastel Icon Action Cards */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="flex w-full items-center justify-between rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-left shadow-xs transition hover:border-[#00B14F]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F9EE] text-[#00B14F]">
                  <Crosshair className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#111827] sm:text-sm">
                    Use my current location
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Auto-detect nearest fast delivery hub
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#6B7280]" />
            </button>

            <Link
              href="/account"
              onClick={() => setLocationModalOpen(false)}
              className="flex w-full items-center justify-between rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-left shadow-xs transition hover:border-[#1E88E5]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E88E5]">
                  <Plus className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#111827] sm:text-sm">
                    Add new address
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Save Home, Work or Other delivery address
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#6B7280]" />
            </Link>
          </div>

          {/* Saved Addresses */}
          <div className="space-y-2">
            <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
              Saved addresses
            </p>
            {customer.addresses.length > 0 ? (
              customer.addresses.map((addr, idx) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => {
                    selectZoneByPincode(addr.pincode);
                    setLocationModalOpen(false);
                  }}
                  className="flex w-full items-start justify-between gap-3 rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-left shadow-xs hover:border-[#00B14F]"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#00796B]">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#111827]">
                          {addr.type || "Home"}
                        </span>
                        {(addr.isDefault || idx === 0) && (
                          <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1E88E5]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        {addr.houseFlat}, {addr.streetArea}, {addr.town}{" "}
                        {addr.pincode}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#6B7280]" />
                </button>
              ))
            ) : (
              zones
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
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left shadow-xs transition ${
                        active
                          ? "border-[#00B14F] bg-[#E6F9EE]/40"
                          : "border-[#F3F4F6] bg-white hover:border-[#00B14F]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#00796B]">
                          <MapPin className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[#111827]">
                              {zone.town}
                            </span>
                            {active && (
                              <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1E88E5]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            {zone.district}, {zone.state} • {zone.pincode} (Fast Dispatch Available)
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
                    </button>
                  );
                })
            )}
          </div>

          {/* Bottom Card: Select location on map */}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="flex w-full items-center justify-between rounded-2xl border border-[#F3F4F6] bg-white p-3.5 text-left shadow-xs hover:border-[#00796B]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E0] text-[#D97706]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#111827] sm:text-sm">
                  Select location on map
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  Pin your exact delivery doorstep
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#6B7280]" />
          </button>
        </div>
      </div>
    </div>
  );
}
