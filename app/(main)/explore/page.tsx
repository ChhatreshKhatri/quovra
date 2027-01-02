"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Flame, Sparkles } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { FeedSkeleton, TopicCardSkeleton } from "@/components/Skeletons";
import { FeedFooter } from "@/components/FeedFooter";
import { getTopicMeta } from "@/lib/topics";
import { getPostUrl } from "@/lib/slug";
import { formatCompact } from "@/lib/format";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { useInfiniteScroll } from "@/lib/useInfiniteScroll";
import { getCached, setCached } from "@/lib/clientCache";
import type { QuestionItem } from "@/types";

export default function ExplorePage() {
  const [posts, setPosts] = useState<QuestionItem[]>(
    () => getCached<QuestionItem[]>("questions:list") ?? []
  );
  const [loading, setLoading] = useState(
    () => getCached<QuestionItem[]>("questions:list") === undefined
  );

  const loadPosts = useCallback(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data)) {
          setCached("questions:list", data);
          setPosts(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useLiveRefresh(loadPosts, 15_000);

  const trendingTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of posts) {
      for (const raw of item.questionTags ?? []) {
        const key = raw.trim().toLowerCase();
        if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [posts]);

  const featuredGuides = useMemo(
    () =>
      posts
        .filter((p) => (p.postType ?? "question") === "guide" || (p.pinned && p.isOfficial))
        .slice(0, 3),
    [posts]
  );

  const popularPosts = useMemo(() => {
    const nonPinned = posts.filter((p) => !(p.pinned && p.isOfficial));
    return [...nonPinned]
      .sort((a, b) => {
        const scoreA =
          (a.upVote?.length ?? 0) -
          (a.downVote?.length ?? 0) +
          (a.noOfAnswers ?? a.answer?.length ?? 0) * 2;
        const scoreB =
          (b.upVote?.length ?? 0) -
          (b.downVote?.length ?? 0) +
          (b.noOfAnswers ?? b.answer?.length ?? 0) * 2;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.askedOn).getTime() - new Date(a.askedOn).getTime();
      })
      .slice(0, 4);
  }, [posts]);

  const latestPosts = useMemo(
    () =>
      [...posts].sort(
        (a, b) => new Date(b.askedOn).getTime() - new Date(a.askedOn).getTime()
      ),
    [posts]
  );

  const { visibleCount, hasMore, loadMore, sentinelRef } = useInfiniteScroll(
    latestPosts.length,
    10,
    loading
  );
  const pagedLatest = useMemo(
    () => latestPosts.slice(0, visibleCount),
    [latestPosts, visibleCount]
  );

  return (
    <div className="min-w-0 flex-1 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Explore
        </h1>
        <p className="text-sm text-slate-500">
          Trending topics, featured guides, popular discussions, and fresh perspectives across Quovra.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <TopicCardSkeleton key={i} />
            ))}
          </div>
          <FeedSkeleton count={2} />
        </div>
      ) : (
        <>
          {/* Trending Topics */}
          {trendingTopics.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  <span>Trending topics</span>
                </h2>
                <Link
                  href="/topics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>All topics</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {trendingTopics.map(([slug, count]) => {
                  const meta = getTopicMeta(slug);
                  return (
                    <Link
                      key={slug}
                      href={`/topics/${encodeURIComponent(slug)}`}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-indigo-300 hover:shadow-xs transition space-y-2"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition">
                          {meta.name}
                        </p>
                        <p className="line-clamp-2 text-xs text-slate-500">
                          {meta.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="text-slate-400">
                          {formatCompact(count)} {count === 1 ? "post" : "posts"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-indigo-600">
                          Explore
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Featured Guides */}
          {featuredGuides.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Featured guides</span>
                </h2>
                <Link
                  href="/guides"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>All guides</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {featuredGuides.map((guide) => (
                  <Link
                    key={guide._id}
                    href={getPostUrl(guide._id, guide.questionTitle, guide.postType)}
                    className="group flex flex-col justify-between rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-white to-indigo-50/50 p-4 hover:border-indigo-300 hover:shadow-xs transition space-y-2"
                  >
                    <div className="space-y-1">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Guide
                      </span>
                      <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition leading-snug">
                        {guide.questionTitle}
                      </p>
                      <p className="line-clamp-2 text-xs text-slate-600">
                        {guide.questionBody}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-600">
                      Read guide →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Popular right now */}
          {popularPosts.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  <span>Popular right now</span>
                </h2>
                <Link
                  href="/questions"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>Browse questions</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {popularPosts.map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
              </div>
            </section>
          )}

          {/* Latest community activity */}
          {latestPosts.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Latest community activity
              </h2>
              <div className="space-y-3">
                {pagedLatest.map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
                <FeedFooter
                  hasMore={hasMore}
                  remaining={latestPosts.length - pagedLatest.length}
                  onLoadMore={loadMore}
                  sentinelRef={sentinelRef}
                />
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
