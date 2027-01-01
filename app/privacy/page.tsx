import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Quovra collects, uses, and protects your account information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Privacy Policy</h1>
          <p className="mt-1 text-xs text-slate-500">Last updated: January 2027</p>
        </div>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">1. What we collect</h2>
          <p>
            When you create a Quovra account, we store your display name, email address, hashed
            password, and optional profile details (bio and topics). Your questions and answers
            are public on the platform.
          </p>
        </section>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">2. How we protect it</h2>
          <p>
            Passwords are salted and hashed with bcrypt before storage. Your email address is
            never displayed on public profile pages. Authentication sessions use HTTP-only
            cookies and signed tokens.
          </p>
        </section>
        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-semibold text-slate-900">3. Third-party AI processing</h2>
          <p>
            When you explicitly request an AI answer, the relevant question content is sent to
            the Gemini API to generate a response. We do not sell your personal information.
          </p>
        </section>
      </div>
    </main>
  );
}
