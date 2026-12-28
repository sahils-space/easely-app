"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, Send, Trash2 } from "lucide-react";
import { ProductQuestion } from "@/types/store";

export function QnaModerationTab() {
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [replies, setReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    fetch("/api/qna?all=1", { cache: "no-store" })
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
  }, []);

  const handleAnswer = async (qId: string) => {
    const answer = (replies[qId] ?? "").trim();
    if (!answer) return;
    const res = await fetch("/api/qna", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: qId,
        answeredBy: "Official Seller",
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

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/qna?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setQuestions((prev) => prev.filter((x) => x.id !== id));
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4 text-xs">
      <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
        <HelpCircle className="h-4 w-4 text-[#00796B]" />
        Product Q&amp;A Moderation ({questions.length})
      </h2>

      {loading ? (
        <p className="text-[#6B7280]">Loading questions...</p>
      ) : questions.length === 0 ? (
        <p className="text-[#6B7280]">No product questions yet.</p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[#E5E7EB] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#111827]">
                  {q.productTitle}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDelete(q.id)}
                  className="rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
                  aria-label="Delete question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-[#4B5563]">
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
                  className="h-8 flex-1 rounded-lg border border-[#E5E7EB] px-2.5"
                />
                <button
                  type="button"
                  onClick={() => void handleAnswer(q.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#111827] px-3 font-bold text-white"
                >
                  <Send className="h-3 w-3" /> Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
