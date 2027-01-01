"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { BrandLogo } from "@/components/BrandLogo";

type AuthMode = "signin" | "register" | "forgot";

function getPasswordStrength(value: string): { label: string; score: number; color: string } {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) return { label: "Weak", score: 1, color: "bg-red-400" };
  if (score === 2) return { label: "Fair", score: 2, color: "bg-amber-400" };
  if (score === 3) return { label: "Good", score: 3, color: "bg-teal-500" };
  return { label: "Strong", score: 4, color: "bg-emerald-500" };
}

function getSafeNextUrl(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function AuthPageContent() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMode: AuthMode =
    searchParams.get("mode") === "register" || searchParams.get("mode") === "signup"
      ? "register"
      : "signin";
  const nextUrl = getSafeNextUrl(searchParams.get("next"));

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "register";
  const strength = getPasswordStrength(password);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (isSignup && trimmedName.length < 2) {
      setError("Display name must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (isSignup && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isSignup ? "/api/user/signup" : "/api/user/login";
      const payload = isSignup
        ? { name: trimmedName, email: trimmedEmail, password }
        : { email: trimmedEmail, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Authentication failed.");
        return;
      }
      login(data);
      router.push(nextUrl);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8">
      {/* Focused Auth Header */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <BrandLogo size={32} className="rounded-xl transition group-hover:scale-105" />
          <span className="text-[19px] font-bold tracking-tight text-slate-900">
            Quo<span className="text-qovra">vra</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 transition"
        >
          <span aria-hidden="true">←</span>
          <span>Back to feed</span>
        </Link>
      </header>

      {/* Centered Card */}
      <main className="mx-auto my-8 w-full max-w-[420px]">
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-7 sm:p-9 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.08)]">
          {mode === "forgot" ? (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                  Reset password
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Automated password reset emails are not enabled yet on this deployment. If
                  you lost access to your account, please contact the site administrator.
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-indigo-900">
                Email verification and one-time expiring reset links will appear here once
                transactional email delivery is connected.
              </div>

              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="w-full rounded-full bg-qovra py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-950">
                  {isSignup ? "Join Quovra" : "Welcome back"}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  {isSignup
                    ? "Create an account to ask questions and share what you know."
                    : "Sign in to your Quovra account."}
                </p>
              </div>

              {isSignup && (
                <div>
                  <label
                    htmlFor="name"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Display name
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 transition"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">Shown on your public profile.</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="e.g. alex@quovra.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 transition"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Password
                  </label>
                  {!isSignup && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isSignup ? 8 : undefined}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    placeholder={isSignup ? "Enter a password" : "Enter your password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-4 pr-11 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {isSignup && (
                  <div className="mt-2 space-y-1.5">
                    {password.length > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                step <= strength.score ? strength.color : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">
                          {strength.label}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-slate-500">Use a long, unique password.</p>
                  </div>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-qovra py-3 text-sm font-semibold text-white shadow-sm hover:shadow-[0_6px_18px_-4px_rgba(79,70,229,0.5)] hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? "Please wait..." : isSignup ? "Create account" : "Sign in"}
              </button>

              <p className="pt-1 text-center text-sm text-slate-600">
                {isSignup ? "Already have an account?" : "New to Quovra?"}{" "}
                <button
                  type="button"
                  onClick={() => switchMode(isSignup ? "signin" : "register")}
                  className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  {isSignup ? "Sign in" : "Create an account"}
                </button>
              </p>
            </form>
          )}
        </div>
      </main>

      {/* Minimal Legal Footer */}
      <footer className="mx-auto flex items-center justify-center gap-3 pb-2 text-xs text-slate-500">
        <Link href="/terms" className="underline underline-offset-2 hover:text-slate-800">
          Terms
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className="underline underline-offset-2 hover:text-slate-800">
          Privacy
        </Link>
      </footer>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
