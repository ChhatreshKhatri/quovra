"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { getPostTypeMeta } from "@/lib/postTypes";
import { getPostUrl } from "@/lib/slug";
import { formatCompact } from "@/lib/format";
import type { QuestionItem } from "@/types";

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

function rankPost(item: QuestionItem, term: string): number {
  if (!term) return 1;
  const title = item.questionTitle.toLowerCase();
  const body = item.questionBody.toLowerCase();
  const tags = (item.questionTags ?? []).map((t) => t.toLowerCase());

  if (title === term) return 100;
  if (title.startsWith(term)) return 40;
  if (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(title)) {
    return 25;
  }
  if (title.includes(term)) return 15;
  if (tags.some((t) => t === term)) return 12;
  if (tags.some((t) => t.includes(term))) return 8;
  if (body.includes(term)) return 2;
  return 0;
}

export function CommandSearch({ open, onClose }: CommandSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  // Start at -1 so Enter opens /search?q=... unless user explicitly highlights a suggestion
  const [selectedIndex, setSelectedIndex] = useState(-1);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      inputRef.current?.focus();
      setSelectedIndex(-1);
    }, 20);
    if (!loaded) {
      fetch("/api/questions/get", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          setQuestions(Array.isArray(data) ? data : []);
          setLoaded(true);
        })
        .catch(() => setLoaded(true));
    }
    return () => clearTimeout(t);
  }, [open, loaded]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const raw = query.trim().toLowerCase();
  const topicOnly = raw.startsWith("#");
  const term = topicOnly ? raw.slice(1).trim() : raw;

  const { matchedPosts, matchedTopics } = useMemo(() => {
    const topicCounts = new Map<string, number>();
    for (const q of questions) {
      for (const t of q.questionTags ?? []) {
        const key = t.trim().toLowerCase();
        if (key) topicCounts.set(key, (topicCounts.get(key) ?? 0) + 1);
      }
    }

    const qMatches = topicOnly
      ? []
      : questions
          .map((q) => ({ q, score: rankPost(q, term) }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((x) => x.q);

    const tMatches = Array.from(topicCounts.entries())
      .filter(([name]) => !term || name.includes(term))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { matchedPosts: qMatches, matchedTopics: tMatches };
  }, [questions, term, topicOnly]);

  const entries = useMemo(() => {
    const list: { href: string; label: string; kind: string; meta: string }[] = [];
    for (const q of matchedPosts) {
      const votes = (q.upVote?.length ?? 0) - (q.downVote?.length ?? 0);
      const replies = q.noOfAnswers ?? q.answer?.length ?? 0;
      const typeMeta = getPostTypeMeta(q.postType);
      list.push({
        href: getPostUrl(q._id, q.questionTitle, q.postType),
        label: q.questionTitle,
        kind: typeMeta.label,
        meta: `${formatCompact(votes)} votes · ${formatCompact(replies)} replies`,
      });
    }
    for (const [name, count] of matchedTopics) {
      list.push({
        href: `/topics/${encodeURIComponent(name)}`,
        label: `#${name}`,
        kind: "Topic",
        meta: `${formatCompact(count)} ${count === 1 ? "post" : "posts"}`,
      });
    }
    return list;
  }, [matchedPosts, matchedTopics]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    setQuery("");
    setSelectedIndex(-1);
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, Math.max(entries.length - 1, -1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && entries[selectedIndex]) {
        navigate(entries[selectedIndex].href);
      } else {
        navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/35 px-4 pt-20 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search questions, articles, or #topics..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {entries.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-500">
              No quick matches. Press Enter to view full search.
            </p>
          ) : (
            entries.map((item, idx) => (
              <button
                key={`${item.kind}-${item.href}`}
                type="button"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => navigate(item.href)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                  idx === selectedIndex
                    ? "bg-indigo-50 text-indigo-800"
                    : "text-slate-800 hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.meta}</p>
                </div>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {item.kind}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ Navigate · Enter Search · Esc Close</span>
          <button
            type="button"
            onClick={() => navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search")}
            className="font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            View all results →
          </button>
        </div>
      </div>
    </div>
  );
}
