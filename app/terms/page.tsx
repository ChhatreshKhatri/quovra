import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Community guidelines and terms of service for using Quovra.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline mb-6"
      >
        ← Back to feed
      </Link>
      <div className="rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xs space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Terms of Service</h1>
          <p className="mt-1 text-xs text-slate-500">Last updated: January 2027</p>
        </div>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">1. Community standards</h2>
          <p>
            Quovra is a space for respectful questions, answers, and knowledge sharing. Keep
            discussions constructive, avoid spam or harassment, and only post content you have
            the right to share.
          </p>
        </section>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">2. Accounts &amp; security</h2>
          <p>
            You are responsible for safeguarding your account credentials and for activity under
            your account. Use a long, unique password and do not share it with others.
          </p>
        </section>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">3. AI-generated content</h2>
          <p>
            Quovra offers optional AI-powered insights generated from Gemini. AI responses are
            clearly labeled and provided for informational assistance — always verify critical
            technical or factual details before relying on them.
          </p>
        </section>
      </div>
    </main>
  );
}
