"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const SELLER_SESSION_KEY = "easely_seller_session_v1";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { sellers, loginCustomer } = useStore();
  const [status, setStatus] = useState("Completing sign-in...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const next = searchParams.get("next") || "/";
        const hashParams = new URLSearchParams(
          window.location.hash.replace(/^#/, "")
        );
        const accessToken =
          hashParams.get("access_token") || searchParams.get("access_token");
        const errDesc =
          hashParams.get("error_description") ||
          searchParams.get("error_description");

        if (errDesc) {
          setError(decodeURIComponent(errDesc));
          return;
        }

        if (!accessToken) {
          setError("No sign-in token received. Please try signing in again.");
          return;
        }

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!supabaseUrl || !anonKey) {
          setError("Supabase Auth configuration missing.");
          return;
        }

        const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${accessToken}`,
          },
        });
        const userData = (await userRes.json()) as {
          id?: string;
          email?: string;
          user_metadata?: {
            full_name?: string;
            name?: string;
            avatar_url?: string;
            picture?: string;
          };
        };

        if (!userRes.ok || !userData.email) {
          setError("Could not verify your account session.");
          return;
        }

        const cleanEmail = userData.email.toLowerCase();
        const displayName =
          userData.user_metadata?.full_name ||
          userData.user_metadata?.name ||
          cleanEmail.split("@")[0];
        const avatarUrl =
          userData.user_metadata?.avatar_url ||
          userData.user_metadata?.picture ||
          undefined;

        loginCustomer(displayName, "", cleanEmail, userData.id, avatarUrl);

        if (next.startsWith("/seller")) {
          const matchedSeller = sellers.find(
            (s) => s.email.toLowerCase() === cleanEmail
          );
          if (matchedSeller) {
            try {
              sessionStorage.setItem(SELLER_SESSION_KEY, matchedSeller.id);
            } catch {
              // ignore storage failures
            }
          }
        }

        setStatus(`Signed in as ${cleanEmail}`);
        setTimeout(() => {
          router.replace(next);
        }, 500);
      } catch {
        setError("Sign-in callback failed. Please try again.");
      }
    };

    run();
  }, [loginCustomer, router, sellers]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4">
      <div className="w-full rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center shadow-sm">
        {error ? (
          <div className="space-y-3">
            <p className="text-sm font-bold text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => router.replace("/account")}
              className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-bold text-white"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {status.startsWith("Signed in") ? (
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#0C831F]" />
            ) : (
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#2874F0]" />
            )}
            <p className="text-sm font-bold text-[#111827]">{status}</p>
          </div>
        )}
      </div>
    </div>
  );
}
