"use client";

import React from "react";
import { AlertTriangle, Ban, CheckCircle2, Eye, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function ReportsTab() {
  const { reports, moderateReport } = useStore();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <h3 className="text-sm font-extrabold text-[#111827]">
          Customer Reports & Moderation Queue ({reports.length})
        </h3>
        <p className="text-xs text-[#6B7280]">
          Review counterfeit, wrong-price, or quality complaints and take 1-click moderation action.
        </p>
      </div>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280]">
            No customer reports in queue.
          </div>
        ) : (
          reports.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F4F6F8] pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#111827]">{r.id}</span>
                    <span className="rounded-md bg-red-50 px-2 py-0.5 font-bold text-red-600">
                      {r.reason}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        r.status === "Open"
                          ? "bg-amber-50 text-amber-700"
                          : r.status === "Under Review"
                            ? "bg-blue-50 text-[#2874F0]"
                            : r.status === "Actioned"
                              ? "bg-red-50 text-red-600"
                              : "bg-gray-100 text-[#6B7280]"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-[#111827]">
                    Product: {r.productTitle} • Seller: {r.sellerName}
                  </p>
                </div>
                <span className="text-[#6B7280]">
                  Reported by {r.reporterName} •{" "}
                  {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </div>

              <p className="text-[#4B5563]">{r.notes}</p>
              {r.resolutionNote && (
                <p className="rounded-lg bg-[#F4F6F8] px-3 py-1.5 font-semibold text-[#111827]">
                  Resolution: {r.resolutionNote}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => moderateReport(r.id, "Under Review")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 font-bold text-[#2874F0] hover:bg-[#EFF6FF]"
                >
                  <Eye className="h-3.5 w-3.5" /> Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => moderateReport(r.id, "Dismiss")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 font-bold text-[#6B7280] hover:bg-[#F4F6F8]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => moderateReport(r.id, "Warn Seller")}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-bold text-amber-800 hover:bg-amber-100"
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> Warn Seller
                </button>
                <button
                  type="button"
                  onClick={() => moderateReport(r.id, "Delist Product")}
                  className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 font-bold text-orange-700 hover:bg-orange-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delist Product
                </button>
                <button
                  type="button"
                  onClick={() => moderateReport(r.id, "Block Seller")}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700"
                >
                  <Ban className="h-3.5 w-3.5" /> Block Seller
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
