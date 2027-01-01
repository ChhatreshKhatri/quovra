"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { QuestionCard } from "@/components/QuestionCard";
import { clearSaved, getSavedIds, subscribeBookmarks, toggleSaved } from "@/lib/bookmarks";
import { LABELS, ROUTES } from "@/lib/constants";
import type { QuestionItem } from "@/types";

export default function SavedPage() {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = () => setSavedIds(getSavedIds());
    const initTimer = setTimeout(sync, 0);
    const unsub = subscribeBookmarks(sync);

    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setAllQuestions(Array.isArray(data) ? data : []))
      .catch(() => setAllQuestions([]))
      .finally(() => setLoading(false));

    return () => {
      clearTimeout(initTimer);
      unsub();
    };
  }, []);

  const savedQuestions = useMemo(() => {
    const idSet = new Set(savedIds);
    return allQuestions.filter((q) => idSet.has(q._id));
  }, [allQuestions, savedIds]);

  const handleClearAll = () => {
    if (!confirm("Remove all saved posts from this browser?")) return;
    clearSaved();
  };

  return (
    <main className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
      <Sidebar />

      <div className="min-w-0 flex-1 max-w-3xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {LABELS.saved}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{LABELS.savedLocalHint}</p>
          </div>

          {savedQuestions.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-200/70 bg-white"
              />
            ))}
          </div>
        ) : savedQuestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300/80 bg-white/70 px-6 py-14 text-center space-y-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Bookmark className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              {LABELS.savedEmptyTitle}
            </h2>
            <p className="max-w-sm text-sm text-slate-500">{LABELS.savedEmptyHint}</p>
            <Link
              href={ROUTES.home}
              className="mt-1 inline-flex rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
            >
              Browse posts
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {savedQuestions.map((question) => (
              <div key={question._id} className="space-y-1.5">
                <QuestionCard question={question} />
                <div className="flex justify-end pr-1">
                  <button
                    type="button"
                    onClick={() => toggleSaved(question._id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 transition cursor-pointer"
                  >
                    <Bookmark className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{LABELS.removeSaved}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
