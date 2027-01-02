"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { FeedSkeleton } from "@/components/Skeletons";
import { FeedFooter } from "@/components/FeedFooter";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { clearSaved, subscribeSaved, toggleSaved } from "@/lib/saved";
import { LABELS, ROUTES } from "@/lib/constants";
import { useInfiniteScroll } from "@/lib/useInfiniteScroll";
import { getCached, setCached } from "@/lib/clientCache";
import type { QuestionItem } from "@/types";

export default function SavedPage() {
  const { session, ready } = useAuth();
  const { showToast } = useToast();
  const userId = session?.result._id ?? null;
  const token = session?.token ?? null;

  const cacheKey = userId ? `saved:${userId}` : null;
  const [savedQuestions, setSavedQuestions] = useState<QuestionItem[]>(
    () => (cacheKey ? getCached<QuestionItem[]>(cacheKey) : undefined) ?? []
  );
  const [loading, setLoading] = useState(
    () => (cacheKey ? getCached<QuestionItem[]>(cacheKey) === undefined : true)
  );

  useEffect(() => {
    if (!userId || !token) {
      const t = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(t);
    }

    let cancelled = false;
    const fetchSaved = () => {
      fetch("/api/user/saved?full=1", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && Array.isArray(data?.posts)) {
            setCached(`saved:${userId}`, data.posts);
            setSavedQuestions(data.posts);
          }
        })
        .catch(() => {
          if (!cancelled) setSavedQuestions([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    };

    fetchSaved();
    const unsub = subscribeSaved(fetchSaved);

    return () => {
      cancelled = true;
      unsub();
    };
  }, [userId, token]);

  const handleClearAll = () => {
    if (!userId || !token || !confirm("Remove all saved posts for this account?")) return;
    setSavedQuestions([]);
    clearSaved(userId, token);
    showToast({ message: "Cleared all saved posts.", variant: "info" });
  };

  const { visibleCount, hasMore, loadMore, sentinelRef } = useInfiniteScroll(
    savedQuestions.length,
    10,
    loading
  );
  const visibleSaved = useMemo(
    () => savedQuestions.slice(0, visibleCount),
    [savedQuestions, visibleCount]
  );

  return (
      <div className="min-w-0 flex-1 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {LABELS.saved}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {userId
                ? LABELS.savedLocalHint
                : "Sign in to view and manage your saved posts."}
            </p>
          </div>

          {userId && savedQuestions.length > 0 && (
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

        {!ready ? (
          <FeedSkeleton count={2} />
        ) : !userId ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300/80 bg-white/70 px-6 py-14 text-center space-y-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Bookmark className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              Sign in to see your saved posts
            </h2>
            <p className="max-w-sm text-sm text-slate-500">
              Saved posts are private to your account. Sign in to view or save posts for later.
            </p>
            <Link
              href={`${ROUTES.auth}?next=${encodeURIComponent(ROUTES.saved)}`}
              className="mt-1 inline-flex rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
            >
              Sign in
            </Link>
          </div>
        ) : loading ? (
          <FeedSkeleton count={2} />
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
            {visibleSaved.map((question) => (
              <div key={question._id} className="space-y-1.5">
                <PostCard post={question} />
                <div className="flex justify-end pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSavedQuestions((prev) => prev.filter((q) => q._id !== question._id));
                      toggleSaved(question._id, userId, token);
                      showToast({ message: "Removed from saved.", variant: "info" });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 transition cursor-pointer"
                  >
                    <Bookmark className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{LABELS.removeSaved}</span>
                  </button>
                </div>
              </div>
            ))}
            <FeedFooter
              hasMore={hasMore}
              remaining={savedQuestions.length - visibleSaved.length}
              onLoadMore={loadMore}
              sentinelRef={sentinelRef}
            />
          </div>
        )}
      </div>
  );
}
