"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { FeedFooter } from "@/components/FeedFooter";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { POST_TYPES, type PostType } from "@/lib/postTypes";
import { getRelatedTopics, getTopicMeta } from "@/lib/topics";
import { formatCompact } from "@/lib/format";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { useInfiniteScroll } from "@/lib/useInfiniteScroll";
import type { QuestionItem } from "@/types";

export default function TopicDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { session, updateUser } = useAuth();
  const { showToast } = useToast();
  const decodedSlug = decodeURIComponent(slug ?? "").trim().toLowerCase();
  const meta = getTopicMeta(decodedSlug);
  const relatedTopics = useMemo(() => getRelatedTopics(decodedSlug), [decodedSlug]);
  const isFollowing = Boolean(session?.result.tags?.includes(decodedSlug));
  const [followBusy, setFollowBusy] = useState(false);

  const handleToggleFollow = async () => {
    if (!session) {
      router.push(`/auth?next=${encodeURIComponent(`/topics/${decodedSlug}`)}`);
      return;
    }
    setFollowBusy(true);
    try {
      const res = await fetch("/api/user/topics", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ slug: decodedSlug }),
      });
      const data = await res.json();
      if (res.ok && data?.user) {
        updateUser(data.user);
        showToast({
          message: data.following
            ? `Following ${meta.name}.`
            : `Unfollowed ${meta.name}.`,
          variant: data.following ? "success" : "info",
        });
      } else if (!res.ok) {
        showToast({
          message: data?.message ?? "Could not update topic follow.",
          variant: "error",
        });
      }
    } finally {
      setFollowBusy(false);
    }
  };

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<"all" | PostType>("all");
  const [sort, setSort] = useState<"latest" | "popular">("latest");

  const refreshTopic = useCallback(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data)) setQuestions(data);
      })
      .catch(() => {});
  }, []);

  useLiveRefresh(refreshTopic, 15_000);

  useEffect(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setQuestions(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const topicPosts = useMemo(
    () =>
      questions.filter((q) =>
        (q.questionTags ?? []).some((t) => t.trim().toLowerCase() === decodedSlug)
      ),
    [questions, decodedSlug]
  );

  const contributorCount = useMemo(
    () => new Set(topicPosts.map((p) => p.userPosted).filter(Boolean)).size,
    [topicPosts]
  );

  const filtered = useMemo(() => {
    const list =
      typeFilter === "all"
        ? topicPosts
        : topicPosts.filter((p) => (p.postType ?? "question") === typeFilter);
    return [...list].sort((a, b) => {
      if (sort === "popular") {
        const sa = (a.upVote?.length ?? 0) - (a.downVote?.length ?? 0);
        const sb = (b.upVote?.length ?? 0) - (b.downVote?.length ?? 0);
        return sb - sa;
      }
      return new Date(b.askedOn).getTime() - new Date(a.askedOn).getTime();
    });
  }, [topicPosts, typeFilter, sort]);

  const { visibleCount, hasMore, loadMore, sentinelRef } = useInfiniteScroll(
    filtered.length,
    10,
    loading
  );
  const visibleItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  return (
    <div className="min-w-0 flex-1 space-y-5">
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <Link
            href="/topics"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            ← All topics
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                {meta.name}
              </h1>
              <p className="text-sm text-slate-600">{meta.description}</p>
              <p className="text-xs text-slate-500 pt-1">
                {formatCompact(topicPosts.length)}{" "}
                {topicPosts.length === 1 ? "post" : "posts"} ·{" "}
                {formatCompact(contributorCount)}{" "}
                {contributorCount === 1 ? "contributor" : "contributors"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={followBusy}
                onClick={handleToggleFollow}
                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                  isFollowing
                    ? "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {isFollowing ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Follow</span>
                  </>
                )}
              </button>
              <Link
                href="/ask"
                className="inline-flex shrink-0 rounded-full bg-qovra px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-110 transition"
              >
                + Create post
              </Link>
            </div>
          </div>

          {relatedTopics.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
              <span className="text-[11px] font-medium text-slate-400 mr-1">Related:</span>
              {relatedTopics.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/topics/${encodeURIComponent(rel.slug)}`}
                  className="rounded-full border border-slate-200 bg-slate-50/70 px-2.5 py-0.5 text-xs font-medium text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition"
                >
                  {rel.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setTypeFilter("all")}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                typeFilter === "all"
                  ? "bg-qovra text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
              }`}
            >
              All
            </button>
            {POST_TYPES.map((pt) => (
              <button
                key={pt.value}
                type="button"
                onClick={() => setTypeFilter(pt.value)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  typeFilter === pt.value
                    ? "bg-qovra text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
                }`}
              >
                {pt.pluralLabel}
              </button>
            ))}
          </div>

          <div className="flex rounded-full border border-slate-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSort("latest")}
              className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                sort === "latest" ? "bg-qovra text-white" : "text-slate-600"
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              onClick={() => setSort("popular")}
              className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                sort === "popular" ? "bg-qovra text-white" : "text-slate-600"
              }`}
            >
              Popular
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              No posts in {meta.name} yet
            </p>
            <Link
              href="/ask"
              className="inline-flex rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white"
            >
              Create the first post
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => (
              <PostCard key={item._id} post={item} />
            ))}
            <FeedFooter
              hasMore={hasMore}
              remaining={filtered.length - visibleItems.length}
              onLoadMore={loadMore}
              sentinelRef={sentinelRef}
            />
          </div>
        )}
    </div>
  );
}
