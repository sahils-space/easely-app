"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Megaphone, XCircle } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { FeaturedBoost } from "@/types/store";

export function BoostRequestsTab() {
  const [boosts, setBoosts] = useState<FeaturedBoost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/boosts?all=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; boosts?: FeaturedBoost[] }) => {
        if (active && d.ok && Array.isArray(d.boosts)) {
          setBoosts(d.boosts);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAction = async (id: string, action: "approve" | "reject") => {
    const res = await fetch("/api/boosts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const data = (await res.json()) as { ok?: boolean; boost?: FeaturedBoost };
    if (res.ok && data.ok && data.boost) {
      setBoosts((prev) => prev.map((b) => (b.id === id ? data.boost! : b)));
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4 text-xs">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
          <Megaphone className="h-4 w-4 text-[#00B14F]" />
          Featured Boost Requests ({boosts.length})
        </h2>
        <p className="text-[#6B7280]">
          Approve or reject seller featured ad slots. Approved boosts auto-expire after their duration.
        </p>
      </div>

      {loading ? (
        <p className="text-[#6B7280]">Loading boost requests...</p>
      ) : boosts.length === 0 ? (
        <p className="text-[#6B7280]">No boost requests yet.</p>
      ) : (
        <div className="space-y-2.5">
          {boosts.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3.5"
            >
              <div>
                <p className="font-extrabold text-[#111827]">{b.targetTitle}</p>
                <p className="text-[#6B7280]">
                  Seller: <strong>{b.sellerName}</strong> • {b.durationDays} Days (
                  {formatPrice(b.feeAmount)})
                  {b.expiresAt
                    ? ` • Expires: ${new Date(b.expiresAt).toLocaleString()}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    b.status === "live"
                      ? "bg-[#ECFDF5] text-[#0C831F]"
                      : b.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {b.status}
                </span>
                {b.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleAction(b.id, "approve")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0C831F] px-2.5 py-1.5 font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAction(b.id, "reject")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 font-bold text-red-600"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
