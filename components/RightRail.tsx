"use client";

import Link from "next/link";
import { formatCompact } from "@/lib/format";

interface TrendingTopic {
  name: string;
  count: number;
}

const STARTER_TOPICS = ["web-development", "ai-tools", "nextjs", "career-growth"];

export function RightRail({ topics }: { topics: TrendingTopic[] }) {
  const hasRealTopics = topics.length > 0;

  return (
    <aside className="hidden xl:block w-68 shrink-0 self-start sticky top-24">
      <div className="max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto no-scrollbar pb-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            {hasRealTopics ? "Trending topics" : "Explore topics"}
          </h2>

          <div className="space-y-2.5">
            {hasRealTopics
              ? topics.slice(0, 4).map((topic) => (
                  <Link
                    key={topic.name}
                    href={`/topics/${encodeURIComponent(topic.name)}`}
                    className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 -mx-2.5 hover:bg-indigo-50/70 transition"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 group-hover:text-indigo-700 transition">
                        #{topic.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatCompact(topic.count)} {topic.count === 1 ? "post" : "posts"}
                      </p>
                    </div>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition">›</span>
                  </Link>
                ))
              : STARTER_TOPICS.map((topic) => (
                  <Link
                    key={topic}
                    href={`/ask`}
                    className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 -mx-2.5 hover:bg-indigo-50/70 transition"
                  >
                    <p className="truncate text-sm font-medium text-slate-700 group-hover:text-indigo-700 transition">
                      #{topic}
                    </p>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition">›</span>
                  </Link>
                ))}
          </div>

          <Link
            href="/topics"
            className="inline-block text-xs font-semibold text-indigo-600 hover:underline pt-1"
          >
            Browse all topics →
          </Link>
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/60 p-5 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-qovra text-xs font-bold text-white">
              ✦
            </span>
            <h2 className="text-sm font-bold text-slate-900">
              AI-assisted insights
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Quovra uses Gemini streaming inside every discussion to distill key points and offer instant answers — always clearly separated from community replies.
          </p>
          <Link
            href="/how-it-works"
            className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            How Quovra works →
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Community guidelines</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Stay curious, share real context, and keep conversations respectful and constructive.
          </p>
          <Link
            href="/how-it-works#guidelines"
            className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            Read guidelines →
          </Link>
        </div>
      </div>
    </aside>
  );
}
