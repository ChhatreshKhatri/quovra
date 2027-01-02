"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import type { QuestionItem } from "@/types";
import { PostCard } from "./PostCard";
import { FeedSkeleton } from "./Skeletons";
import { RightRail } from "./RightRail";
import { FeedFooter } from "./FeedFooter";
import { POST_TYPES, type PostType } from "@/lib/postTypes";
import { getPostUrl } from "@/lib/slug";
import { STARTER_TOPICS } from "@/lib/constants";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { useInfiniteScroll } from "@/lib/useInfiniteScroll";
import { getCached, setCached } from "@/lib/clientCache";

type SortMode = "newest" | "votes" | "unanswered" | "discussed";

const PAGE_SIZE = 10;
const HERO_DISMISSED_KEY = "quovra-hero-dismissed";
const heroListeners = new Set<() => void>();
const subscribeHero = (cb: () => void) => {
  heroListeners.add(cb);
  return () => {
    heroListeners.delete(cb);
  };
};
const getHeroDismissedClient = () => {
  try {
    return window.localStorage.getItem(HERO_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
};
const getHeroDismissedServer = () => false;

export function PostsFeed({
  heading,
  showHero = false,
  showRightRail = true,
  defaultTypeFilter = "all",
}: {
  heading: string;
  showHero?: boolean;
  showRightRail?: boolean;
  defaultTypeFilter?: "all" | "reading" | PostType;
}) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const activeTag = searchParams.get("tag") ?? "";

  const [questions, setQuestions] = useState<QuestionItem[]>(
    () => getCached<QuestionItem[]>("questions:list") ?? []
  );
  const [loading, setLoading] = useState(
    () => getCached<QuestionItem[]>("questions:list") === undefined
  );
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("newest");
  const [postTypeFilter, setPostTypeFilter] = useState<"all" | "reading" | PostType>(
    defaultTypeFilter
  );
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const currentTopic = (selectedTopic || activeTag).trim().toLowerCase();
  const heroDismissed = useSyncExternalStore(
    subscribeHero,
    getHeroDismissedClient,
    getHeroDismissedServer
  );

  const dismissHero = () => {
    try {
      window.localStorage.setItem(HERO_DISMISSED_KEY, "1");
      document.documentElement.dataset.heroDismissed = "1";
    } catch {
      // ignore storage errors
    }
    heroListeners.forEach((cb) => cb());
  };

  const restoreHero = () => {
    try {
      window.localStorage.removeItem(HERO_DISMISSED_KEY);
      delete document.documentElement.dataset.heroDismissed;
    } catch {
      // ignore storage errors
    }
    heroListeners.forEach((cb) => cb());
  };

  const refreshFeed = useCallback(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QuestionItem[] | null) => {
        if (Array.isArray(data)) {
          setCached("questions:list", data);
          setQuestions(data);
          setError(null);
        }
      })
      .catch(() => {
        // Silent background refresh — keep existing data visible
      });
  }, []);

  useLiveRefresh(refreshFeed, 15_000);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load questions");
        return res.json();
      })
      .then((data: QuestionItem[]) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : [];
          setCached("questions:list", list);
          setQuestions(list);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load discussions. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const trendingTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      for (const raw of q.questionTags ?? []) {
        const t = raw.trim().toLowerCase();
        if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [questions]);

  const topTopics = useMemo(
    () => trendingTopics.slice(0, 5).map((t) => t.name),
    [trendingTopics]
  );

  // Keep Start here visible on Home even when filtering topics (prevents layout shift)
  const showPinsSection = showHero && !initialQuery;
  const pinnedQuestions = useMemo(() => {
    if (!showPinsSection) return [];
    return questions
      .filter((q) => q.pinned)
      .filter((q) => sort !== "unanswered" || (q.noOfAnswers ?? q.answer?.length ?? 0) === 0)
      .slice(0, 1);
  }, [questions, showPinsSection, sort]);

  const pinnedIds = useMemo(
    () => new Set(pinnedQuestions.map((q) => q._id)),
    [pinnedQuestions]
  );

  const filtered = useMemo(() => {
    const q = initialQuery.trim().toLowerCase();
    const tag = currentTopic;

    let list = questions.filter((item) => {
      if (showPinsSection && !tag && pinnedIds.has(item._id)) return false;
      const matchesTag =
        !tag ||
        (item.questionTags ?? []).some((t) => t.trim().toLowerCase() === tag);
      const matchesQuery =
        !q ||
        item.questionTitle.toLowerCase().includes(q) ||
        item.questionBody.toLowerCase().includes(q) ||
        item.questionTags.some((t) => t.toLowerCase().includes(q));
      const itemType = item.postType ?? "question";
      const matchesType =
        postTypeFilter === "all"
          ? true
          : postTypeFilter === "reading"
            ? ["blog", "guide", "review", "poem"].includes(itemType)
            : itemType === postTypeFilter;
      return matchesTag && matchesQuery && matchesType;
    });

    if (sort === "unanswered") {
      list = list.filter((item) => (item.noOfAnswers ?? item.answer?.length ?? 0) === 0);
    }

    return [...list].sort((a, b) => {
      if (sort === "votes") {
        const sa = (a.upVote?.length ?? 0) - (a.downVote?.length ?? 0);
        const sb = (b.upVote?.length ?? 0) - (b.downVote?.length ?? 0);
        return sb - sa;
      }
      if (sort === "discussed") {
        const ca = a.noOfAnswers ?? a.answer?.length ?? 0;
        const cb = b.noOfAnswers ?? b.answer?.length ?? 0;
        return cb - ca;
      }
      return new Date(b.askedOn).getTime() - new Date(a.askedOn).getTime();
    });
  }, [questions, initialQuery, currentTopic, sort, postTypeFilter, showPinsSection, pinnedIds]);

  const totalReplies = useMemo(
    () => filtered.reduce((sum, q) => sum + (q.noOfAnswers ?? q.answer?.length ?? 0), 0),
    [filtered]
  );

  const isReadingView = defaultTypeFilter === "reading";
  const activeTypeMeta =
    postTypeFilter !== "all" && postTypeFilter !== "reading"
      ? POST_TYPES.find((p) => p.value === postTypeFilter) ?? null
      : null;
  const typeTopics = useMemo(() => {
    if (!activeTypeMeta) return trendingTopics;
    const counts = new Map<string, number>();
    for (const q of questions) {
      if ((q.postType ?? "question") !== activeTypeMeta.value) continue;
      for (const raw of q.questionTags ?? []) {
        const t = raw.trim().toLowerCase();
        if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [questions, activeTypeMeta, trendingTopics]);

  const countLabel = activeTypeMeta
    ? filtered.length === 1
      ? activeTypeMeta.label.toLowerCase()
      : activeTypeMeta.pluralLabel.toLowerCase()
    : filtered.length === 1
      ? "post"
      : "posts";
  const replyLabel = totalReplies === 1 ? "reply" : "replies";
  const emptyCtaHref = activeTypeMeta ? `/ask?type=${activeTypeMeta.value}` : "/ask";
  const emptyCtaLabel = activeTypeMeta
    ? activeTypeMeta.submitLabel
    : "Create the first post";
  const emptyHeading = activeTypeMeta
    ? `No ${activeTypeMeta.pluralLabel.toLowerCase()} yet`
    : "No posts yet — start the conversation";
  const emptySubtitle = activeTypeMeta
    ? `Be the first to share ${/^[aeiou]/i.test(activeTypeMeta.label) ? "an" : "a"} ${activeTypeMeta.label.toLowerCase()} with the Quovra community.`
    : "Ask a question or publish a post on any topic and get community replies plus instant streaming insights from Quovra AI.";

  const { visibleCount, hasMore, loadMore, sentinelRef } = useInfiniteScroll(
    filtered.length,
    PAGE_SIZE,
    loading
  );
  const visiblePosts = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const sortTabs: { id: SortMode; label: string }[] =
    postTypeFilter === "question" || postTypeFilter === "all"
      ? [
          { id: "newest", label: "Latest" },
          { id: "votes", label: "Top" },
          { id: "unanswered", label: "Unanswered" },
        ]
      : postTypeFilter === "discussion"
        ? [
            { id: "newest", label: "Latest" },
            { id: "votes", label: "Top" },
            { id: "unanswered", label: "No replies" },
          ]
        : [
            { id: "newest", label: "Latest" },
            { id: "votes", label: "Top" },
            { id: "discussed", label: "Most discussed" },
          ];

  const activeSort: SortMode = sortTabs.some((t) => t.id === sort) ? sort : "newest";

  return (
    <div className="flex min-w-0 flex-1 gap-6">
      <div className="min-w-0 flex-1 space-y-4 sm:space-y-5">
        {showHero && !initialQuery && !activeTag && !heroDismissed && (
          <section
            data-quovra-hero
            className="relative overflow-hidden rounded-2xl bg-qovra px-4 py-3.5 sm:px-6 sm:py-5 text-white shadow-[0_14px_34px_-16px_rgba(79,70,229,0.5)] ring-1 ring-inset ring-white/15"
          >
            <button
              type="button"
              aria-label="Dismiss welcome banner"
              onClick={dismissHero}
              className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[11px] text-white hover:bg-white/25 transition cursor-pointer"
            >
              ✕
            </button>
            <div className="flex flex-col gap-3 pr-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 max-w-xl">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
                  Discover. Discuss. Connect.
                </h1>
                <p className="text-xs sm:text-sm text-white/90">
                  Ask questions, publish articles, share stories, and explore insights powered by community and AI.
                </p>
              </div>

              <Link
                href="/ask"
                className="inline-flex shrink-0 self-start sm:self-auto items-center justify-center rounded-full bg-white px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-900 shadow-sm hover:bg-white/90 transition"
              >
                Start creating
              </Link>
            </div>
          </section>
        )}

        {showHero && !initialQuery && !activeTag && heroDismissed && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100/90 bg-gradient-to-r from-indigo-50/70 to-cyan-50/40 px-3.5 py-2">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-700">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
              <span className="truncate">
                <span className="sm:hidden">Welcome to Quovra</span>
                <span className="hidden sm:inline">Discover. Discuss. Connect.</span>
              </span>
            </div>
            <button
              type="button"
              onClick={restoreHero}
              className="shrink-0 rounded-full border border-indigo-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-700 shadow-xs hover:bg-indigo-600 hover:border-indigo-600 hover:text-white transition cursor-pointer"
            >
              Show banner
            </button>
          </div>
        )}

        {/* Separate compact Start Here section for global pinned official guides */}
        {pinnedQuestions.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Start here</h2>
              <Link
                href="/how-it-works"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                How Quovra works →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {pinnedQuestions.map((pin) => (
                <Link
                  key={pin._id}
                  href={getPostUrl(pin._id, pin.questionTitle, pin.postType)}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-white to-indigo-50/60 px-4 py-3.5 hover:border-indigo-300 hover:shadow-xs transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition">
                      {pin.questionTitle}
                    </p>
                    <p className="line-clamp-1 text-xs text-slate-600">
                      {pin.questionBody}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-full bg-indigo-100/80 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      Guide
                    </span>
                    <span className="text-slate-400 group-hover:text-indigo-600 transition">›</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {(defaultTypeFilter === "all" || defaultTypeFilter === "reading") && (
          <nav
            aria-label="Browse by type"
            className="flex md:hidden items-center gap-4 overflow-x-auto no-scrollbar border-b border-slate-300/70 pr-4"
          >
            {isReadingView ? (
              <>
                <button
                  type="button"
                  onClick={() => setPostTypeFilter("reading")}
                  className={`shrink-0 border-b-2 pb-2 text-xs transition cursor-pointer ${
                    postTypeFilter === "reading"
                      ? "border-indigo-600 font-bold text-indigo-700"
                      : "border-transparent font-medium text-slate-700 hover:text-indigo-700"
                  }`}
                >
                  All writing
                </button>
                {POST_TYPES.filter((pt) =>
                  ["blog", "guide", "review", "poem"].includes(pt.value)
                ).map((pt) => (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => setPostTypeFilter(pt.value)}
                    className={`shrink-0 border-b-2 pb-2 text-xs transition cursor-pointer ${
                      postTypeFilter === pt.value
                        ? "border-indigo-600 font-bold text-indigo-700"
                        : "border-transparent font-medium text-slate-700 hover:text-indigo-700"
                    }`}
                  >
                    {pt.pluralLabel}
                  </button>
                ))}
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className={`shrink-0 border-b-2 pb-2 text-xs transition ${
                    postTypeFilter === "all"
                      ? "border-indigo-600 font-bold text-indigo-700"
                      : "border-transparent font-medium text-slate-700 hover:text-indigo-700"
                  }`}
                >
                  All
                </Link>
                {POST_TYPES.map((pt) => {
                  const hrefMap: Record<PostType, string> = {
                    question: "/questions",
                    discussion: "/discussions",
                    blog: "/articles",
                    guide: "/guides",
                    review: "/reviews",
                    poem: "/creative",
                  };
                  return (
                    <Link
                      key={pt.value}
                      href={hrefMap[pt.value]}
                      className={`shrink-0 border-b-2 pb-2 text-xs transition ${
                        postTypeFilter === pt.value
                          ? "border-indigo-600 font-bold text-indigo-700"
                          : "border-transparent font-medium text-slate-700 hover:text-indigo-700"
                      }`}
                    >
                      {pt.pluralLabel}
                    </Link>
                  );
                })}
              </>
            )}
          </nav>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {showHero && !initialQuery && !activeTag && !heroDismissed ? (
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                Community feed
              </h2>
            ) : (
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900">
                {activeTag ? `#${activeTag}` : heading}
              </h1>
            )}
            {(!showHero || initialQuery || currentTopic) && (
              <p className="text-xs text-slate-500 mt-0.5">
                {initialQuery
                  ? `${filtered.length} results for "${initialQuery}"`
                  : currentTopic
                    ? `${filtered.length} ${countLabel} in #${currentTopic}`
                    : totalReplies > 0
                      ? `${filtered.length} ${countLabel} · ${totalReplies} ${replyLabel}`
                      : `${filtered.length} ${countLabel}`}
              </p>
            )}
          </div>

          <div className="grid w-full grid-cols-3 min-[420px]:flex min-[420px]:w-auto shrink-0 rounded-full border border-slate-200 bg-white p-0.5 text-[11px] sm:text-xs shadow-xs">
            {sortTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSort(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 sm:px-3 py-1 text-center font-medium transition cursor-pointer ${
                  activeSort === tab.id
                    ? "bg-qovra text-white shadow-xs"
                    : "text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {topTopics.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-fade-r pr-6 md:pr-0 pb-0.5 -mt-1.5 sm:mt-0">
            <button
              type="button"
              onClick={() => setSelectedTopic("")}
              className={`shrink-0 rounded-full px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                !currentTopic
                  ? "bg-slate-900 text-white shadow-xs"
                  : "sm:border sm:border-slate-200 sm:bg-white text-slate-600 hover:bg-slate-200/60 sm:hover:border-slate-400 hover:text-slate-900"
              }`}
            >
              All
            </button>
            {topTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() =>
                  setSelectedTopic((prev) => (prev === topic ? "" : topic))
                }
                className={`shrink-0 rounded-full px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                  currentTopic === topic
                    ? "bg-slate-900 text-white shadow-xs"
                    : "sm:border sm:border-slate-200 sm:bg-white text-slate-600 hover:bg-slate-200/60 sm:hover:border-slate-400 hover:text-slate-900"
                }`}
              >
                #{topic}
              </button>
            ))}
            {currentTopic && (
              <button
                type="button"
                onClick={() => setSelectedTopic("")}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                × Clear
              </button>
            )}
            <Link
              href="/topics"
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50/70 transition"
            >
              More topics →
            </Link>
          </div>
        )}

        {loading ? (
          <FeedSkeleton count={3} />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-600">
              ✦
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">{emptyHeading}</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">{emptySubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {STARTER_TOPICS.map((topic) => (
                <Link
                  key={topic}
                  href={emptyCtaHref}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition"
                >
                  #{topic}
                </Link>
              ))}
            </div>
            <div className="pt-2">
              <Link
                href={emptyCtaHref}
                className="inline-flex rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
              >
                {emptyCtaLabel}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {visiblePosts.map((q) => (
              <PostCard key={q._id} post={q} />
            ))}

            <FeedFooter
              hasMore={hasMore}
              remaining={filtered.length - visiblePosts.length}
              onLoadMore={loadMore}
              sentinelRef={sentinelRef}
            />
          </div>
        )}
      </div>

      {showRightRail && (
        <RightRail
          topics={activeTypeMeta ? typeTopics : trendingTopics}
          typeMeta={activeTypeMeta}
          postCount={filtered.length}
          replyCount={totalReplies}
        />
      )}
    </div>
  );
}
