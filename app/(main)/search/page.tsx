"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PostCard } from "@/components/PostCard";
import { FeedSkeleton } from "@/components/Skeletons";
import { FeedFooter } from "@/components/FeedFooter";
import { POST_TYPES, isValidPostType, type PostType } from "@/lib/postTypes";
import { getTopicMeta } from "@/lib/topics";
import { formatCompact } from "@/lib/format";
import { useInfiniteScroll } from "@/lib/useInfiniteScroll";
import { getCached, setCached } from "@/lib/clientCache";
import type { QuestionItem } from "@/types";

function rankPost(item: QuestionItem, q: string): number {
  if (!q) return 1;
  const title = item.questionTitle.toLowerCase();
  const body = item.questionBody.toLowerCase();
  const tags = (item.questionTags ?? []).map((t) => t.toLowerCase());

  if (title === q) return 100;
  if (title.startsWith(q)) return 40;
  if (new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(title)) {
    return 25;
  }
  if (title.includes(q)) return 15;
  if (tags.some((t) => t === q)) return 12;
  if (tags.some((t) => t.includes(q))) return 8;
  if (body.includes(q)) return 2;
  return 0;
}

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") ?? "";
  const activeTopic = searchParams.get("topic") ?? "";
  const paramType = searchParams.get("type");
  const initialTab: "all" | "topics" | PostType =
    paramType === "topics"
      ? "topics"
      : isValidPostType(paramType)
        ? paramType
        : "all";

  const [input, setInput] = useState(initialQuery);
  const [sort, setSort] = useState<"relevance" | "latest">("relevance");
  const [unansweredOnly, setUnansweredOnly] = useState(false);
  const [questions, setQuestions] = useState<QuestionItem[]>(
    () => getCached<QuestionItem[]>("questions:list") ?? []
  );
  const [loading, setLoading] = useState(
    () => getCached<QuestionItem[]>("questions:list") === undefined
  );

  useEffect(() => {
    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setCached("questions:list", list);
        setQuestions(list);
      })
      .finally(() => setLoading(false));
  }, []);

  const q = initialQuery.trim().toLowerCase();
  const topic = activeTopic.trim().toLowerCase();

  const updateUrl = (nextQ: string, nextType: "all" | "topics" | PostType) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (topic) params.set("topic", topic);
    if (nextType !== "all") params.set("type", nextType);
    const qs = params.toString();
    router.push(`/search${qs ? `?${qs}` : ""}`);
  };

  const allMatchedPosts = useMemo(() => {
    const scored = questions
      .map((item) => {
        if (topic && !item.questionTags.some((t) => t.toLowerCase() === topic)) {
          return null;
        }
        if (unansweredOnly && (item.noOfAnswers ?? item.answer?.length ?? 0) > 0) {
          return null;
        }
        const score = rankPost(item, q);
        return score > 0 ? { item, score } : null;
      })
      .filter((x): x is { item: QuestionItem; score: number } => x !== null);

    return scored
      .sort((a, b) => {
        if (sort === "relevance" && b.score !== a.score) return b.score - a.score;
        return new Date(b.item.askedOn).getTime() - new Date(a.item.askedOn).getTime();
      })
      .map((x) => x.item);
  }, [questions, q, topic, unansweredOnly, sort]);

  const visiblePosts = useMemo(() => {
    if (initialTab === "all" || initialTab === "topics") return allMatchedPosts;
    return allMatchedPosts.filter((p) => (p.postType ?? "question") === initialTab);
  }, [allMatchedPosts, initialTab]);

  const matchedTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of questions) {
      for (const raw of item.questionTags ?? []) {
        const key = raw.trim().toLowerCase();
        if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .filter(([name]) => !q || name.includes(q))
      .sort((a, b) => b[1] - a[1]);
  }, [questions, q]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl(input, initialTab);
  };

  const postsScroll = useInfiniteScroll(visiblePosts.length, 10, loading);
  const topicsScroll = useInfiniteScroll(matchedTopics.length, 12, loading);
  const pagedPosts = useMemo(
    () => visiblePosts.slice(0, postsScroll.visibleCount),
    [visiblePosts, postsScroll.visibleCount]
  );
  const pagedTopics = useMemo(
    () => matchedTopics.slice(0, topicsScroll.visibleCount),
    [matchedTopics, topicsScroll.visibleCount]
  );

  return (
    <div className="min-w-0 flex-1 space-y-5">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {q ? (
            <>
              Search results for <span className="text-indigo-700">&ldquo;{initialQuery}&rdquo;</span>
            </>
          ) : (
            "Search"
          )}
        </h1>
        {!loading && (
          <p className="text-xs text-slate-500">
            {formatCompact(allMatchedPosts.length)}{" "}
            {allMatchedPosts.length === 1 ? "matching post" : "matching posts"} ·{" "}
            {formatCompact(matchedTopics.length)}{" "}
            {matchedTopics.length === 1 ? "matching topic" : "matching topics"}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2 pt-1">
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search questions, articles, guides, or topics..."
            className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          />
          <button
            type="submit"
            className="rounded-full bg-qovra px-5 py-2 text-sm font-semibold text-white hover:brightness-110 transition cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => updateUrl(initialQuery, "all")}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              initialTab === "all"
                ? "bg-qovra text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:text-indigo-700"
            }`}
          >
            All ({formatCompact(allMatchedPosts.length)})
          </button>
          {POST_TYPES.map((pt) => (
            <button
              key={pt.value}
              type="button"
              onClick={() => updateUrl(initialQuery, pt.value)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                initialTab === pt.value
                  ? "bg-qovra text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:text-indigo-700"
              }`}
            >
              {pt.pluralLabel}
            </button>
          ))}
          <button
            type="button"
            onClick={() => updateUrl(initialQuery, "topics")}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              initialTab === "topics"
                ? "bg-qovra text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:text-indigo-700"
            }`}
          >
            Topics ({formatCompact(matchedTopics.length)})
          </button>
        </div>

        {initialTab !== "topics" && (
          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={unansweredOnly}
                onChange={(e) => setUnansweredOnly(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              Unanswered
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "relevance" | "latest")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="relevance">Relevance</option>
              <option value="latest">Latest</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <FeedSkeleton count={3} />
      ) : initialTab === "topics" ? (
        matchedTopics.length === 0 ? (
          <p className="text-sm text-slate-500">No matching topics found.</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pagedTopics.map(([slug, count]) => {
                const meta = getTopicMeta(slug);
                return (
                  <Link
                    key={slug}
                    href={`/topics/${encodeURIComponent(slug)}`}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-indigo-300 hover:shadow-sm transition space-y-1.5"
                  >
                    <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-600">
                      {meta.name}
                    </p>
                    <p className="line-clamp-2 text-xs text-slate-500">{meta.description}</p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {formatCompact(count)} {count === 1 ? "post" : "posts"}
                    </p>
                  </Link>
                );
              })}
            </div>
            <FeedFooter
              hasMore={topicsScroll.hasMore}
              remaining={matchedTopics.length - pagedTopics.length}
              onLoadMore={topicsScroll.loadMore}
              sentinelRef={topicsScroll.sentinelRef}
            />
          </div>
        )
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">No matching posts</p>
          <p className="text-xs text-slate-500">Try a broader keyword or create a new post.</p>
          <Link
            href="/ask"
            className="mt-2 inline-flex rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white"
          >
            Create post
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedPosts.map((item) => (
            <PostCard key={item._id} post={item} />
          ))}
          <FeedFooter
            hasMore={postsScroll.hasMore}
            remaining={visiblePosts.length - pagedPosts.length}
            onLoadMore={postsScroll.loadMore}
            sentinelRef={postsScroll.sentinelRef}
          />
        </div>
      )}
    </div>
  );
}

function SearchResultsKeyed() {
  const searchParams = useSearchParams();
  return <SearchResultsContent key={searchParams.get("q") ?? ""} />;
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 flex-1 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Search
          </h1>
          <FeedSkeleton count={3} />
        </div>
      }
    >
      <SearchResultsKeyed />
    </Suspense>
  );
}
