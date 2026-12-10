"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";
import { DeliveryZone } from "@/types/store";

export function ZonesTab() {
  const { zones, upsertZone } = useStore();
  const [pincode, setPincode] = useState("");
  const [town, setTown] = useState("");
  const [district, setDistrict] = useState("");
  const [state] = useState("Jammu & Kashmir");
  const [deliveryType, setDeliveryType] = useState<"quick" | "standard">("quick");
  const [etaText, setEtaText] = useState("20 mins");
  const [deliveryFee, setDeliveryFee] = useState("19");
  const [freeAbove, setFreeAbove] = useState("299");

  const handleAddZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim()) || !town.trim() || !district.trim()) return;
    const zone: DeliveryZone = {
      id: `zone-${pincode.trim()}`,
      pincode: pincode.trim(),
      town: town.trim(),
      district: district.trim(),
      state: state.trim() || "India",
      deliveryType,
      etaText: etaText.trim() || (deliveryType === "quick" ? "15 mins" : "1–2 Day Delivery"),
      deliveryFee: Number(deliveryFee) || 0,
      freeAbove: Number(freeAbove) || 299,
      codEnabled: true,
      isServiceable: true,
    };
    upsertZone(zone);
    setPincode("");
    setTown("");
    setDistrict("");
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAddZone}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-4 text-xs"
      >
        <input
          type="text"
          maxLength={6}
          placeholder="6-digit Pincode *"
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
          className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
        />
        <input
          type="text"
          placeholder="Town / Area *"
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
        <select
          value={deliveryType}
          onChange={(e) => setDeliveryType(e.target.value as "quick" | "standard")}
          className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
        >
          <option value="quick">Quick Commerce</option>
          <option value="standard">Standard Delivery</option>
        </select>
        <input
          type="text"
          placeholder="ETA Text (e.g. 15 mins)"
          value={etaText}
          onChange={(e) => setEtaText(e.target.value)}
          className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
        />
        <input
          type="number"
          placeholder="Delivery Fee (₹)"
          value={deliveryFee}
          onChange={(e) => setDeliveryFee(e.target.value)}
          className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
        />
        <input
          type="number"
          placeholder="Free Above (₹)"
          value={freeAbove}
          onChange={(e) => setFreeAbove(e.target.value)}
          className="h-10 rounded-xl border border-[#E5E7EB] px-3 font-medium"
        />
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0C831F] font-extrabold text-white hover:bg-[#096A19]"
        >
          <Plus className="h-4 w-4" /> Add Zone
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
            <tr>
              <th className="p-3">Pincode</th>
              <th className="p-3">Town / District</th>
              <th className="p-3">Type</th>
              <th className="p-3">ETA</th>
              <th className="p-3">Fee / Free Above</th>
              <th className="p-3">COD</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="p-3 font-extrabold text-[#111827]">{z.pincode}</td>
                <td className="p-3">
                  {z.town}, {z.district}
                </td>
                <td className="p-3 capitalize">{z.deliveryType}</td>
                <td className="p-3 font-semibold text-[#0C831F]">{z.etaText}</td>
                <td className="p-3">
                  {formatPrice(z.deliveryFee)} / Free ≥ {formatPrice(z.freeAbove)}
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => upsertZone({ ...z, codEnabled: !z.codEnabled })}
                    className={`rounded-md px-2 py-0.5 font-bold ${
                      z.codEnabled
                        ? "bg-[#ECFDF5] text-[#0C831F]"
                        : "bg-gray-100 text-[#6B7280]"
                    }`}
                  >
                    {z.codEnabled ? "Enabled" : "Disabled"}
                  </button>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() =>
                      upsertZone({ ...z, isServiceable: !z.isServiceable })
                    }
                    className={`rounded-md px-2 py-0.5 font-bold ${
                      z.isServiceable
                        ? "bg-[#ECFDF5] text-[#0C831F]"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {z.isServiceable ? "Active" : "Paused"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
