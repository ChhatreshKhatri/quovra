"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your email..." : "Verification link is missing or incomplete."
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok) {
          setStatus("success");
          setMessage(data?.message ?? "Your email is verified!");
        } else {
          setStatus("error");
          setMessage(data?.message ?? "This verification link is invalid or expired.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setMessage("Network error while verifying your email.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm space-y-5">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size={40} className="rounded-xl" />
          {status === "success" ? (
            <CheckCircle2 className="h-10 w-10 text-emerald-500" aria-hidden="true" />
          ) : status === "error" ? (
            <XCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
          ) : (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900">
            {status === "success"
              ? "Email verified"
              : status === "error"
                ? "Verification failed"
                : "Verifying email"}
          </h1>
          <p className="text-sm text-slate-600">{message}</p>
        </div>

        <Link
          href={status === "success" ? "/" : "/auth"}
          className="inline-flex w-full items-center justify-center rounded-full bg-qovra py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
        >
          {status === "success" ? "Go to Quovra" : "Back to Sign in"}
        </Link>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
          <div className="w-full rounded-3xl border border-slate-200/80 bg-white/95 p-8 shadow-sm text-center space-y-3">
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
            <p className="text-xs text-slate-500">Verifying email...</p>
          </div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
