"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { MarkdownText } from "./MarkdownText";
import { useAuth } from "./AuthProvider";

interface AiAnswerPanelProps {
  questionId: string;
}

export function AiAnswerPanel({ questionId }: AiAnswerPanelProps) {
  const { session } = useAuth();
  const router = useRouter();
  const [content, setContent] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleGenerate = async () => {
    if (!session) {
      router.push(`/auth?next=${encodeURIComponent(`/questions/${questionId}`)}`);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setContent("");
    setError(null);
    setStreaming(true);

    try {
      const res = await fetch("/api/ai/answer", {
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
        setError(data?.message ?? "Failed to generate AI answer.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          setContent((prev) => prev + chunk);
        }
      }
      const tail = decoder.decode();
      if (tail) setContent((prev) => prev + tail);
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        setError("Connection interrupted while streaming AI answer.");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#6366f1]/45 to-[#06b6d4]/45 p-[1px] shadow-xs">
      <div className="rounded-[15px] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles
              className={`h-4 w-4 text-indigo-600 ${streaming ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-zinc-950">Quovra AI</h3>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              {streaming ? "Streaming…" : "AI-generated"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-90 transition cursor-pointer"
              >
                {content ? "Regenerate" : "Get AI Answer"}
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        {content ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 text-sm leading-relaxed text-zinc-800">
              <MarkdownText content={content} />
              {streaming && (
                <span className="ml-0.5 inline-block h-4 w-1.5 align-middle rounded-xs bg-indigo-600 animate-pulse" />
              )}
            </div>

            {!streaming && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
                <span className="text-[11px] text-zinc-500">
                  AI answers stay separate from community replies.
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            Stream an instant AI-generated answer grounded in this thread. Shown separately from
            community replies.
          </p>
        )}
      </div>
    </section>
  );
}
