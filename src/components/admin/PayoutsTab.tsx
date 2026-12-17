"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function PayoutsTab() {
  const { payoutLedger, orders, settlePayout } = useStore();
  const [utrInputs, setUtrInputs] = useState<Record<string, string>>({});

  const sellerSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        sellerName: string;
        deliveredCount: number;
        gross: number;
        commission: number;
        shipping: number;
        pending: number;
        settled: number;
      }
    >();
    const deliveredIds = new Set(
      orders.filter((o) => o.status === "Delivered").map((o) => o.id)
    );
    for (const p of payoutLedger) {
      const cur = map.get(p.sellerId) ?? {
        sellerName: p.sellerName,
        deliveredCount: 0,
        gross: 0,
        commission: 0,
        shipping: 0,
        pending: 0,
        settled: 0,
      };
      if (deliveredIds.has(p.orderId)) cur.deliveredCount += 1;
      cur.gross += p.grossAmount;
      cur.commission += p.platformCommission;
      cur.shipping += p.deliveryFee;
      if (p.status === "Pending") cur.pending += p.netSellerPayout;
      else cur.settled += p.netSellerPayout;
      map.set(p.sellerId, cur);
    }
    return Array.from(map.entries());
  }, [payoutLedger, orders]);

  return (
    <div className="space-y-6">
      {/* Grouped Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sellerSummary.map(([sellerId, s]) => (
          <div
            key={sellerId}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs space-y-2"
          >
            <p className="text-sm font-extrabold text-[#111827]">
              {s.sellerName}
            </p>
            <div className="flex justify-between text-[#6B7280]">
              <span>Gross Sales ({s.deliveredCount} delivered)</span>
              <span className="font-bold text-[#111827]">
                {formatPrice(s.gross)}
              </span>
            </div>
            <div className="flex justify-between text-[#2874F0]">
              <span>Platform Commission</span>
              <span className="font-bold">−{formatPrice(s.commission)}</span>
            </div>
            <div className="flex justify-between text-[#6B7280]">
              <span>Shipping Deductions</span>
              <span className="font-bold">−{formatPrice(s.shipping)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E5E7EB] pt-2">
              <span className="font-bold text-amber-700">Pending Payout</span>
              <span className="font-extrabold text-amber-700">
                {formatPrice(s.pending)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-[#0C831F]">Paid Payout</span>
              <span className="font-extrabold text-[#0C831F]">
                {formatPrice(s.settled)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Order-by-Order Ledger */}
      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8] text-[#6B7280]">
            <tr>
              <th className="p-3">Order / Ledger ID</th>
              <th className="p-3">Seller</th>
              <th className="p-3">Gross</th>
              <th className="p-3">Commission (Profit)</th>
              <th className="p-3">Shipping</th>
              <th className="p-3">Net Seller Payout</th>
              <th className="p-3">Status / Settlement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {payoutLedger.map((entry) => (
              <tr key={entry.id}>
                <td className="p-3">
                  <p className="font-extrabold text-[#111827]">
                    {entry.orderId}
                  </p>
                  <p className="text-[11px] text-[#6B7280]">{entry.id}</p>
                </td>
                <td className="p-3 font-bold text-[#111827]">
                  {entry.sellerName}
                </td>
                <td className="p-3 font-semibold">
                  {formatPrice(entry.grossAmount)}
                </td>
                <td className="p-3 font-bold text-[#2874F0]">
                  {formatPrice(entry.platformCommission)} ({entry.commissionPct}%)
                </td>
                <td className="p-3 font-semibold text-[#6B7280]">
                  −{formatPrice(entry.deliveryFee)}
                </td>
                <td className="p-3 font-extrabold text-[#0C831F]">
                  {formatPrice(entry.netSellerPayout)}
                </td>
                <td className="p-3">
                  {entry.status === "Settled" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 font-bold text-[#0C831F]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Settled (
                      {entry.transactionRef})
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="UTR / Ref #"
                        value={utrInputs[entry.id] ?? ""}
                        onChange={(e) =>
                          setUtrInputs((prev) => ({
                            ...prev,
                            [entry.id]: e.target.value,
                          }))
                        }
                        className="h-8 w-28 rounded-lg border border-[#E5E7EB] px-2 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          settlePayout(
                            entry.id,
                            utrInputs[entry.id] || `UTR${Date.now()}`
                          )
                        }
                        className="rounded-lg bg-[#0C831F] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#096A19]"
                      >
                        Mark Settled
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
