"use client";

import React, { useEffect, useState } from "react";
import { BadgeCheck, HelpCircle, MessageCircle, Send } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Product, ProductQuestion } from "@/types/store";

export function ProductQnaSection({ product }: { product: Product }) {
  const { customer, setAuthPromptOpen } = useStore();
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [questionText, setQuestionText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/qna?productId=${encodeURIComponent(product.id)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { ok?: boolean; questions?: ProductQuestion[] }) => {
        if (active && d.ok && Array.isArray(d.questions)) {
          setQuestions(d.questions);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [product.id]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.isLoggedIn || !customer.email) {
      setAuthPromptOpen(true);
      return;
    }
    const clean = questionText.trim();
    if (!clean) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/qna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productTitle: product.title,
          sellerId: product.sellerId,
          customerEmail: customer.email,
          customerName: customer.name || "Shopper",
          question: clean,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        question?: ProductQuestion;
        error?: string;
      };
      if (res.ok && data.ok && data.question) {
        setQuestions((prev) => [data.question!, ...prev]);
        setQuestionText("");
        setFeedback("Question posted! The seller will answer shortly.");
      } else {
        setFeedback(data.error || "Could not post question.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
          <HelpCircle className="h-4 w-4 text-[#00796B]" />
          Questions &amp; Answers ({questions.length})
        </h2>
        <span className="text-[11px] font-semibold text-[#6B7280]">
          Ask about edition, size, warranty, or dispatch
        </span>
      </div>

      <form onSubmit={handleAsk} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder="Have a question? Ask the seller..."
          className="h-10 flex-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#00796B] px-4 text-xs font-extrabold text-white hover:bg-[#00695C] disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          {submitting ? "Posting..." : "Ask Question"}
        </button>
      </form>

      {feedback && (
        <p className="text-xs font-bold text-[#00B14F]">{feedback}</p>
      )}

      {questions.length === 0 ? (
        <p className="text-xs text-[#6B7280]">
          No questions asked yet. Be the first to ask about this product!
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[#F3F4F6] bg-[#F7F8FA] p-3 text-xs space-y-1.5"
            >
              <p className="font-extrabold text-[#111827]">
                Q: {q.question}
              </p>
              {q.answer ? (
                <div className="flex items-start gap-2 pt-1">
                  <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00B14F]" />
                  <div>
                    <p className="font-medium text-[#374151]">
                      <strong className="text-[#111827]">A:</strong> {q.answer}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E6F9EE] px-2 py-0.5 text-[10px] font-extrabold text-[#00796B]">
                      <BadgeCheck className="h-3 w-3" /> Official Seller
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] font-semibold text-[#6B7280]">
                  Awaiting seller response...
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
