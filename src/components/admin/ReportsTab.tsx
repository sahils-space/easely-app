"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Ban, CheckCircle2, Eye, MessageSquare, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ComplaintStatus, OrderComplaint } from "@/types/store";

export function ReportsTab() {
  const { reports, moderateReport } = useStore();
  const [complaints, setComplaints] = useState<OrderComplaint[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/complaints", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; complaints?: OrderComplaint[] }) => {
        if (d.ok && Array.isArray(d.complaints)) {
          setComplaints(d.complaints);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleUpdateComplaint = async (id: string, status: ComplaintStatus) => {
    const reply = replyDrafts[id];
    const res = await fetch("/api/complaints", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, ...(reply !== undefined ? { reply } : {}) }),
    }).catch(() => null);
    if (res?.ok) {
      const d = (await res.json()) as { complaint?: OrderComplaint };
      if (d.complaint) {
        setComplaints((prev) =>
          prev.map((c) => (c.id === id ? d.complaint! : c))
        );
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Customer Order Complaints */}
      <div className="space-y-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
            <MessageSquare className="h-4 w-4 text-[#1E88E5]" /> Customer Order
            Complaints ({complaints.length})
          </h3>
          <p className="text-xs text-[#6B7280]">
            Update status (Open → In Review → Resolved) and send replies visible to customers in /account.
          </p>
        </div>

        {complaints.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center text-xs text-[#6B7280]">
            No customer order complaints submitted yet.
          </div>
        ) : (
          complaints.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6F8] pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-[#111827]">{c.id}</span>
                  <span className="rounded bg-[#FFF3E0] px-2 py-0.5 font-bold text-[#B45309]">
                    {c.issueType}
                  </span>
                  <span className="text-[#6B7280]">
                    Order {c.orderId} • {c.sellerName}
                  </span>
                </div>
                <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 font-bold text-[#1E88E5]">
                  {c.status}
                </span>
              </div>
              <p className="text-[#111827]">
                <strong>{c.customerName}:</strong> {c.message}
              </p>
              {c.imageUrl && (
                <img
                  src={c.imageUrl}
                  alt="Complaint attachment"
                  className="h-20 w-20 rounded-xl border border-[#E5E7EB] object-cover"
                />
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Write admin/seller reply..."
                  value={replyDrafts[c.id] ?? c.reply ?? ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  className="h-8 flex-1 rounded-lg border border-[#E5E7EB] px-2.5"
                />
                {(["Open", "In Review", "Resolved"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void handleUpdateComplaint(c.id, st)}
                    className={`h-8 rounded-lg px-2.5 font-bold ${
                      c.status === st
                        ? "bg-[#0C831F] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F4F6F8]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Product Reports */}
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
