"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";

interface EmailOtpGoogleAuthProps {
  nextPath?: string;
  defaultEmail?: string;
  title?: string;
  subtitle?: string;
  onVerified: (user: { id: string; email: string; name: string }) => void;
}

export function EmailOtpGoogleAuth({
  nextPath = "/account",
  defaultEmail = "",
  title = "Sign in with Google or Email OTP",
  subtitle = "Enter your Gmail / email address to receive a 6-digit verification code.",
  onVerified,
}: EmailOtpGoogleAuthProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setMessage(null);
    setGoogleLoading(true);
    try {
      const res = await fetch(
        `/api/auth/google?next=${encodeURIComponent(nextPath)}`
      );
      const data = (await res.json()) as {
        enabled?: boolean;
        url?: string;
        error?: string;
      };
      if (data.enabled && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(
        data.error ||
          "Google Sign-In is not enabled yet. Please use Email OTP below."
      );
    } catch {
      setError("Could not start Google Sign-In. Please use Email OTP below.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setStep("otp");
      setMessage(
        data.message ||
          `OTP sent to ${cleanEmail}. Enter the 6-digit code from your email.`
      );
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!otp.trim()) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          token: otp.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: { id: string; email: string; name: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || "Invalid or expired OTP.");
        return;
      }
      setMessage("Verified! Signing you in...");
      onVerified(data.user);
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-sm font-extrabold text-[#111827]">{title}</h2>
        <p className="text-xs text-[#6B7280]">{subtitle}</p>
      </div>

      {/* Continue with Google Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-bold text-[#111827] shadow-xs transition hover:bg-[#F9FAFB] disabled:opacity-60"
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        )}
        Continue with Google
      </button>

      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#9CA3AF]">
        <div className="h-px flex-1 bg-[#E5E7EB]" />
        OR EMAIL OTP
        <div className="h-px flex-1 bg-[#E5E7EB]" />
      </div>

      {step === "email" ? (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="email"
              required
              placeholder="Enter your Gmail / Email (e.g. sahilsspace20@gmail.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] pl-9 pr-3 text-xs font-medium outline-none focus:border-[#0C831F]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096b18] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Send Email OTP <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Enter 6-digit OTP from email"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] pl-9 pr-3 text-xs font-bold tracking-widest outline-none focus:border-[#0C831F]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0C831F] px-4 text-xs font-extrabold text-white hover:bg-[#096b18] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Sign In
                </>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError(null);
              }}
              className="font-semibold text-[#2874F0] hover:underline"
            >
              Change email ({email})
            </button>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={loading}
              className="font-semibold text-[#0C831F] hover:underline"
            >
              Resend OTP
            </button>
          </div>
        </form>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-[#0C831F]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
          {error}
        </div>
      )}
    </div>
  );
}
