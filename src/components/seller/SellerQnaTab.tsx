"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, Send } from "lucide-react";
import { ProductQuestion, Seller } from "@/types/store";

export function SellerQnaTab({ seller }: { seller: Seller }) {
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [replies, setReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    fetch(`/api/qna?sellerId=${encodeURIComponent(seller.id)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; questions?: ProductQuestion[] }) => {
        if (active && d.ok && Array.isArray(d.questions)) {
          setQuestions(d.questions);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [seller.id]);

  const handleAnswer = async (qId: string) => {
    const answer = (replies[qId] ?? "").trim();
    if (!answer) return;
    const res = await fetch("/api/qna", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: qId,
        sellerId: seller.id,
        answeredBy: seller.storeName,
        answer,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      question?: ProductQuestion;
    };
    if (res.ok && data.ok && data.question) {
      setQuestions((prev) =>
        prev.map((x) => (x.id === qId ? data.question! : x))
      );
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4 text-xs">
      <div>
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
          <HelpCircle className="h-4 w-4 text-[#00796B]" />
          Customer Product Questions ({questions.length})
        </h2>
        <p className="text-[#6B7280]">
          Reply to customer questions — answers appear publicly with an Official Seller badge.
        </p>
      </div>

      {loading ? (
        <p className="text-[#6B7280]">Loading questions...</p>
      ) : questions.length === 0 ? (
        <p className="text-[#6B7280]">No customer questions yet.</p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[#E5E7EB] p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#00796B]">
                  {q.productTitle}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    q.answer
                      ? "bg-[#ECFDF5] text-[#0C831F]"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {q.answer ? "Answered" : "Unanswered"}
                </span>
              </div>
              <p className="font-bold text-[#111827]">
                {q.customerName}: &ldquo;{q.question}&rdquo;
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={replies[q.id] ?? q.answer ?? ""}
                  onChange={(e) =>
                    setReplies((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write official answer..."
                  className="h-9 flex-1 rounded-xl border border-[#E5E7EB] px-3"
                />
                <button
                  type="button"
                  onClick={() => void handleAnswer(q.id)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0C831F] px-3.5 font-extrabold text-white hover:bg-[#096A19]"
                >
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
