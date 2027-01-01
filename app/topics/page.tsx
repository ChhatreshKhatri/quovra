"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { formatCompact } from "@/lib/format";
import { getTopicMeta } from "@/lib/topics";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import type { QuestionItem } from "@/types";

export default function TopicsPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"popular" | "alpha">("popular");
  const [loading, setLoading] = useState(true);

  const refreshTopics = useCallback(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data)) setQuestions(data);
      })
      .catch(() => {});
  }, []);

  useLiveRefresh(refreshTopics, 20_000);

  useEffect(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setQuestions(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const topics = useMemo(() => {
    const map = new Map<string, { count: number; authors: Set<string> }>();
    for (const q of questions) {
      for (const raw of q.questionTags ?? []) {
        const slug = raw.trim().toLowerCase();
        if (!slug) continue;
        const entry = map.get(slug) ?? { count: 0, authors: new Set<string>() };
        entry.count += 1;
        if (q.userPosted) entry.authors.add(q.userPosted);
        map.set(slug, entry);
      }
    }

    const term = search.trim().toLowerCase();
    return Array.from(map.entries())
      .map(([slug, stats]) => ({
        ...getTopicMeta(slug),
        count: stats.count,
        contributors: stats.authors.size,
      }))
      .filter(
        (t) =>
          !term ||
          t.name.toLowerCase().includes(term) ||
          t.slug.includes(term) ||
          t.description.toLowerCase().includes(term)
      )
      .sort((a, b) =>
        sort === "alpha" ? a.name.localeCompare(b.name) : b.count - a.count
      );
  }, [questions, search, sort]);

  return (
    <main className="mx-auto flex max-w-6xl gap-8 px-4 py-8">
      <Sidebar />
      <div className="min-w-0 flex-1 space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Explore topics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Discover questions, articles, stories, and conversations around your interests.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex rounded-full border border-slate-200 bg-white p-0.5 text-xs shadow-xs">
            <button
              type="button"
              onClick={() => setSort("popular")}
              className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                sort === "popular"
                  ? "bg-qovra text-white shadow-xs"
                  : "text-slate-600 hover:text-indigo-700"
              }`}
            >
              Popular
            </button>
            <button
              type="button"
              onClick={() => setSort("alpha")}
              className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                sort === "alpha"
                  ? "bg-qovra text-white shadow-xs"
                  : "text-slate-600 hover:text-indigo-700"
              }`}
            >
              A–Z
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No topics match &ldquo;{search}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {topics.map((topic) => (
              <Link
                key={topic.slug}
                href={`/topics/${encodeURIComponent(topic.slug)}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/80 hover:shadow-[0_12px_30px_-14px_rgba(79,70,229,0.24)] space-y-3"
              >
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition">
                    {topic.name}
                  </h2>
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {topic.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-500">
                    {formatCompact(topic.count)} {topic.count === 1 ? "post" : "posts"}
                    {" · "}
                    {formatCompact(topic.contributors)}{" "}
                    {topic.contributors === 1 ? "contributor" : "contributors"}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 group-hover:translate-x-0.5 transition">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
