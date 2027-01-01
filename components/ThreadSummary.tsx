"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MarkdownText } from "./MarkdownText";
import { useAuth } from "./AuthProvider";

interface ThreadSummaryProps {
  questionId: string;
  replyCount: number;
}

export function ThreadSummary({ questionId, replyCount }: ThreadSummaryProps) {
  const { session } = useAuth();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (replyCount < 2) return null;

  const handleSummarize = async () => {
    if (!session) {
      router.push(`/auth?next=${encodeURIComponent(`/questions/${questionId}`)}`);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setExpanded(true);
    setSummary("");
    setError(null);
    setStreaming(true);

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ questionId }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        setError(data?.message ?? "Failed to summarize discussion.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) setSummary((prev) => prev + chunk);
      }
      const tail = decoder.decode();
      if (tail) setSummary((prev) => prev + tail);
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        setError("Connection interrupted while summarizing.");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-indigo-50/40">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm" aria-hidden="true">
            ✨
          </span>
          <h3 className="text-sm font-semibold text-slate-900">Summarize discussion</h3>
          <span className="hidden sm:inline rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-indigo-700 border border-indigo-100">
            AI-generated from {replyCount} replies
          </span>
        </div>

        <div className="flex items-center gap-2">
          {summary && !streaming && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100/70 transition cursor-pointer"
            >
              {expanded ? "Hide" : "Show"}
            </button>
          )}
          {streaming ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSummarize}
              className="rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition cursor-pointer"
            >
              {summary ? "Refresh summary" : "✨ Summarize discussion"}
            </button>
          )}
        </div>
      </div>

      {expanded && (error || summary || streaming) && (
        <div className="border-t border-indigo-100 bg-white/90 px-5 py-4 space-y-2">
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          {summary && (
            <div className="space-y-1">
              <MarkdownText content={summary} />
              {streaming && (
                <span className="ml-0.5 inline-block h-3.5 w-1.5 align-middle rounded-xs bg-indigo-600 animate-pulse" />
              )}
            </div>
          )}
          {!streaming && summary && (
            <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              AI-generated summary — verify details against the original community replies below.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
