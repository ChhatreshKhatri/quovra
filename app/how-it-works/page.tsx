import type { Metadata } from "next";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "How Quovra Works",
  description:
    "Learn how Quovra brings together community discussions, topics, and clearly labeled AI-powered insights.",
};

const STEPS = [
  {
    num: "01",
    title: "Discover",
    body: "Explore questions, browse topics, and press Ctrl/Cmd + K anytime for instant keyboard-first search across discussions and #topics.",
  },
  {
    num: "02",
    title: "Discuss",
    body: "Ask thoughtful questions, share real-world experiences, vote on helpful threads, and contribute clear replies.",
  },
  {
    num: "03",
    title: "Connect",
    body: "Find conversations across engineering, AI tools, productivity, and apps — and exchange diverse perspectives with curious minds.",
  },
  {
    num: "04",
    title: "Explore with AI",
    body: "Click 'Get AI Answer' inside any discussion to stream an instant Gemini-powered answer grounded in the thread's context.",
  },
];

const GUIDELINES = [
  "Be specific and clear — share context and what you've already tried.",
  "Keep discussions respectful, constructive, and focused on ideas.",
  "Avoid duplicate threads by searching with Ctrl/Cmd + K first.",
  "Treat AI responses as helpful starting points — always verify important details.",
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
      <Sidebar />

      <div className="min-w-0 flex-1 max-w-3xl space-y-6">
        <section className="rounded-2xl bg-qovra px-6 py-7 text-white shadow-sm ring-1 ring-inset ring-white/15 space-y-2">
          <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ring-white/25">
            Guide
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome to Quovra
          </h1>
          <p className="text-sm text-white/90 max-w-xl leading-relaxed">
            Discover. Discuss. Connect. — Quovra is where human curiosity meets AI intelligence.
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-2 shadow-xs"
            >
              <span className="text-xs font-bold text-qovra">{step.num}</span>
              <h2 className="text-base font-bold text-slate-900">{step.title}</h2>
              <p className="text-sm leading-relaxed text-slate-600">{step.body}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/50 p-6 space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            Clear distinction: Community vs AI
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Human replies and AI-generated content are never mixed up. Streaming answers appear in a dedicated <span className="font-semibold text-indigo-700">Quovra AI</span> card, and any AI answer saved to a thread is explicitly labeled <span className="font-semibold text-slate-800">Quovra AI</span>. Official guides and announcements carry an <span className="font-semibold text-indigo-700">Official</span> badge from the Quovra Team.
          </p>
        </section>

        <section
          id="guidelines"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-3 shadow-xs"
        >
          <h2 className="text-base font-bold text-slate-900">Community Guidelines</h2>
          <ul className="space-y-2 text-sm text-slate-600 list-disc list-inside">
            {GUIDELINES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/ask"
            className="rounded-full bg-qovra px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
          >
            Start a discussion
          </Link>
          <Link
            href="/questions"
            className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Browse questions
          </Link>
        </div>
      </div>
    </main>
  );
}
