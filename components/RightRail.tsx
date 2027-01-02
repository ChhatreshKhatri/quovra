"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { formatCompact } from "@/lib/format";
import { STARTER_TOPICS } from "@/lib/constants";
import type { PostTypeMeta } from "@/lib/postTypes";

interface TrendingTopic {
  name: string;
  count: number;
}

interface RightRailProps {
  topics: TrendingTopic[];
  typeMeta?: PostTypeMeta | null;
  postCount?: number;
  replyCount?: number;
}

const TYPE_DESCRIPTIONS: Record<string, string> = {
  question: "Ask anything and get clear community answers alongside streaming Quovra AI insights.",
  discussion: "Start open-ended conversations, share viewpoints, and learn from diverse perspectives.",
  blog: "Publish thoughtful articles, deep dives, and personal essays with clean Markdown formatting.",
  guide: "Share step-by-step tutorials, checklists, and practical how-to knowledge.",
  review: "Post honest pros, cons, ratings, and real hands-on experiences.",
  poem: "Express yourself through poems, short stories, and creative pieces with preserved line breaks.",
};

export function RightRail({
  topics,
  typeMeta = null,
  postCount = 0,
  replyCount = 0,
}: RightRailProps) {
  const hasRealTopics = topics.length > 0;

  return (
    <aside className="hidden xl:block w-68 shrink-0 self-start sticky top-24">
      <div className="max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto no-scrollbar pb-4">
        {typeMeta && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
              >
                {typeMeta.pluralLabel}
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {formatCompact(postCount)} {postCount === 1 ? "post" : "posts"}
                {replyCount > 0
                  ? ` · ${formatCompact(replyCount)} ${replyCount === 1 ? "reply" : "replies"}`
                  : ""}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {TYPE_DESCRIPTIONS[typeMeta.value] ?? typeMeta.bodyPlaceholder}
            </p>
            <Link
              href={`/ask?type=${typeMeta.value}`}
              className="inline-flex w-full items-center justify-center rounded-full bg-qovra px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-110 transition"
            >
              {typeMeta.submitLabel}
            </Link>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            {typeMeta
              ? hasRealTopics
                ? `Popular in ${typeMeta.pluralLabel}`
                : "Starter topics"
              : hasRealTopics
                ? "Trending topics"
                : "Explore topics"}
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
                    href={typeMeta ? `/ask?type=${typeMeta.value}` : "/ask"}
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
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-qovra text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-slate-900">
              {typeMeta ? "Smart editor built in" : "AI-assisted insights"}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            {typeMeta
              ? "Draft faster with Markdown formatting, live Preview, Voice input, and review-first AI writing polish."
              : "Quovra uses Gemini streaming inside every discussion to distill key points and offer instant answers — always clearly separated from community replies."}
          </p>
          <Link
            href={typeMeta ? `/ask?type=${typeMeta.value}` : "/how-it-works"}
            className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            {typeMeta ? "Open editor →" : "How Quovra works →"}
          </Link>
        </div>

        {!typeMeta && (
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
        )}
      </div>
    </aside>
  );
}
