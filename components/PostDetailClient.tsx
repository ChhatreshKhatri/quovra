"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  Check,
  Languages,
  Share2,
  Trash2,
} from "lucide-react";
import { AiAnswerPanel } from "@/components/AiAnswerPanel";
import { BrandLogo } from "@/components/BrandLogo";
import { ThreadSummary } from "@/components/ThreadSummary";
import { MarkdownText } from "@/components/MarkdownText";
import { ReplySkeleton } from "@/components/Skeletons";
import { SmartTextarea } from "@/components/SmartTextarea";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { isSaved, subscribeSaved, syncSavedFromServer, toggleSaved } from "@/lib/saved";
import { LABELS, LIMITS } from "@/lib/constants";
import { getPostTypeMeta, estimateReadTime } from "@/lib/postTypes";
import { getPostUrl } from "@/lib/slug";
import { TRANSLATE_TARGETS, getLanguageMeta } from "@/lib/languages";
import { formatTimeAgo } from "@/lib/time";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { getCached, setCached } from "@/lib/clientCache";
import type { QuestionItem } from "@/types";

export function PostDetailClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const { showToast } = useToast();

  const [question, setQuestion] = useState<QuestionItem | null>(
    () => getCached<QuestionItem>(`post:${id}`) ?? null
  );
  const [loading, setLoading] = useState(
    () => getCached<QuestionItem>(`post:${id}`) === undefined
  );
  const [error, setError] = useState<string | null>(null);
  const [answerBody, setAnswerBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // On-demand AI translation state (never translates automatically)
  const [targetLang, setTargetLang] = useState("en");
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translation, setTranslation] = useState<{
    title: string;
    body: string;
    lang: string;
  } | null>(null);
  const [showTranslated, setShowTranslated] = useState(false);

  const handleTranslate = async (langCode: string) => {
    if (!question) return;
    if (!session) {
      router.push(`/auth?next=${encodeURIComponent(`/questions/${id}`)}`);
      return;
    }
    setTargetLang(langCode);
    setTranslating(true);
    setTranslateError(null);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          title: question.questionTitle,
          body: question.questionBody,
          targetLang: langCode,
          postType: question.postType ?? "question",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranslateError(data?.message ?? "Could not translate this post.");
        return;
      }
      setTranslation({ title: data.title, body: data.body, lang: data.targetLang });
      setShowTranslated(true);
    } catch {
      setTranslateError("Network error while translating.");
    } finally {
      setTranslating(false);
    }
  };

  useEffect(() => {
    const uid = session?.result._id ?? null;
    const token = session?.token ?? null;
    const sync = () => setBookmarked(isSaved(id, uid));
    const timer = setTimeout(sync, 0);
    const unsub = subscribeSaved(sync);
    if (uid && token) {
      void syncSavedFromServer(token, uid);
    }
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [id, session]);

  const handleToggleBookmark = () => {
    if (!session) {
      router.push(`/auth?next=${encodeURIComponent(`/questions/${id}`)}`);
      return;
    }
    const nextSaved = toggleSaved(id, session.result._id, session.token);
    setBookmarked(nextSaved);
    showToast({
      message: nextSaved ? "Saved to your account." : "Removed from saved.",
      variant: nextSaved ? "success" : "info",
    });
  };

  const refreshPost = useCallback(() => {
    fetch(`/api/questions/${id}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QuestionItem | null) => {
        if (data?._id) {
          setCached(`post:${id}`, data);
          setQuestion(data);
        }
      })
      .catch(() => {
        // Silent background refresh — don't interrupt reading or typing
      });
  }, [id]);

  useLiveRefresh(refreshPost, 10_000);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/questions/${id}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          if (!cancelled) {
            setError("Discussion not found.");
            setQuestion(null);
          }
          return;
        }
        const data: QuestionItem = await res.json();
        if (!cancelled) {
          setCached(`post:${id}`, data);
          setQuestion(data);
          const sourceLang = data.language || "en";
          setTargetLang((prev) =>
            prev === sourceLang ? (sourceLang === "hi" ? "en" : "hi") : prev
          );
          setError(null);
          const canonical = getPostUrl(data._id, data.questionTitle, data.postType);
          if (window.location.pathname !== canonical) {
            window.history.replaceState(null, "", canonical);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load discussion.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleVote = async (value: "upVote" | "downVote") => {
    if (!session) {
      router.push("/auth");
      return;
    }
    const res = await fetch(`/api/questions/vote/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ value }),
    });
    if (res.ok) {
      const data = await res.json();
      setQuestion((prev) =>
        prev ? { ...prev, upVote: data.upVote, downVote: data.downVote } : prev
      );
    }
  };

  const handleDeleteQuestion = async () => {
    if (!session || !confirm("Delete this question permanently?")) return;
    const res = await fetch(`/api/questions/delete/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (res.ok) {
      router.push("/questions");
    }
  };

  const handlePostAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push("/auth");
      return;
    }
    if (!answerBody.trim()) return;
    setSubmitting(true);
    setReplyError(null);
    try {
      const res = await fetch(`/api/answer/post/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          answerBody: answerBody.trim(),
          userAnswered: session.result.name,
        }),
      });
      if (res.ok) {
        const updated: QuestionItem = await res.json();
        setQuestion(updated);
        setAnswerBody("");
      } else {
        const data = await res.json().catch(() => null);
        setReplyError(data?.message ?? "Failed to post reply.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!session || !confirm("Delete this reply?")) return;
    const res = await fetch(`/api/answer/delete/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ answerId }),
    });
    if (res.ok) {
      const updated: QuestionItem = await res.json();
      setQuestion(updated);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const uid = session?.result._id;
  const hasUp = question?.upVote?.includes(uid ?? "") ?? false;
  const hasDown = question?.downVote?.includes(uid ?? "") ?? false;
  const score = (question?.upVote?.length ?? 0) - (question?.downVote?.length ?? 0);

  return (
      <div className="min-w-0 flex-1 space-y-6">
        {loading ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4 animate-pulse">
              <div className="flex items-center gap-2.5">
                <div className="h-6 w-6 rounded-full bg-slate-200" />
                <div className="h-3.5 w-32 rounded-full bg-slate-200" />
                <div className="h-3 w-16 rounded-full bg-slate-100" />
              </div>
              <div className="h-7 w-3/4 rounded-lg bg-slate-200" />
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-11/12 rounded bg-slate-100" />
                <div className="h-4 w-2/3 rounded bg-slate-100" />
              </div>
              <div className="flex gap-2 pt-2">
                <div className="h-6 w-16 rounded-full bg-slate-100" />
                <div className="h-6 w-20 rounded-full bg-slate-100" />
              </div>
            </div>
            <ReplySkeleton />
          </div>
        ) : error || !question ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error ?? "Discussion not found."}
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {question.isOfficial ? (
                  <BrandLogo size={24} alt="Quovra Team" className="rounded-lg" />
                ) : (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-qovra text-[11px] font-bold text-white">
                    {question.userPosted.charAt(0).toUpperCase()}
                  </span>
                )}
                {question.userId ? (
                  <Link href={`/users/${question.userId}`} className="font-semibold text-slate-800 hover:text-indigo-600">
                    {question.userPosted}
                  </Link>
                ) : (
                  <span className="font-semibold text-slate-800">{question.userPosted}</span>
                )}
                {question.isOfficial && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                    Official
                  </span>
                )}
                {(() => {
                  const meta = getPostTypeMeta(question.postType);
                  return meta.value !== "question" ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  ) : null;
                })()}
                {question.language && question.language !== "en" && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {getLanguageMeta(question.language).name}
                  </span>
                )}
                <span>·</span>
                <span>{formatTimeAgo(question.askedOn)}</span>
                {getPostTypeMeta(question.postType).value !== "question" && (
                  <>
                    <span>·</span>
                    <span>{estimateReadTime(question.questionBody)}</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 leading-snug">
                {showTranslated && translation ? translation.title : question.questionTitle}
              </h1>

              {showTranslated && translation && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-[11px] text-indigo-800">
                  <span>
                    Translated to <strong>{getLanguageMeta(translation.lang).name}</strong> with
                    Gemini AI
                    {question.postType === "poem"
                      ? " · Translations may not preserve every poetic nuance."
                      : "."}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTranslated(false)}
                    className="font-semibold underline cursor-pointer"
                  >
                    View original
                  </button>
                </div>
              )}

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                {showTranslated && translation ? translation.body : question.questionBody}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {question.questionTags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/topics/${encodeURIComponent(tag)}`}
                    className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 hover:bg-indigo-50 hover:text-indigo-700 transition"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Modern segmented vote control */}
                  <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200/90 bg-slate-50/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <button
                    type="button"
                    aria-label="Upvote"
                    aria-pressed={hasUp}
                    onClick={() => handleVote("upVote")}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      hasUp
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700"
                    }`}
                  >
                    <ArrowBigUp
                      className={`h-4 w-4 ${hasUp ? "fill-indigo-600 text-indigo-600" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{score}</span>
                  </button>
                  <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Downvote"
                    aria-pressed={hasDown}
                    onClick={() => handleVote("downVote")}
                    className={`inline-flex items-center px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      hasDown
                        ? "bg-rose-50 text-rose-600"
                        : "text-slate-500 hover:bg-rose-50/70 hover:text-rose-600"
                    }`}
                  >
                    <ArrowBigDown
                      className={`h-4 w-4 ${hasDown ? "fill-rose-500 text-rose-500" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                  {/* On-demand AI translation control */}
                  <div className="inline-flex flex-wrap items-center gap-1.5 text-xs">
                    <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                      <span className="pl-2.5 pr-1 text-slate-400">
                        <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <select
                        aria-label="Translation language"
                        value={targetLang}
                        onChange={(e) => setTargetLang(e.target.value)}
                        className="bg-transparent py-1.5 pr-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
                      >
                        {TRANSLATE_TARGETS.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.name}
                          </option>
                        ))}
                      </select>
                      <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                      <button
                        type="button"
                        disabled={translating || targetLang === (question.language || "en")}
                        onClick={() => handleTranslate(targetLang)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 disabled:opacity-50 transition cursor-pointer"
                      >
                        {translating
                          ? "Translating…"
                          : targetLang === (question.language || "en")
                            ? `Already in ${getLanguageMeta(targetLang).name}`
                            : "Translate"}
                      </button>
                    </div>
                    {translation && !showTranslated && (
                      <button
                        type="button"
                        onClick={() => setShowTranslated(true)}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Show {getLanguageMeta(translation.lang).name}
                      </button>
                    )}
                  </div>
                </div>

                {/* Action buttons: Bookmark, Share / Copy, Delete */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    aria-label={bookmarked ? LABELS.removeSaved : LABELS.saveAction}
                    aria-pressed={bookmarked}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      bookmarked
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${bookmarked ? "fill-indigo-600 text-indigo-600" : ""}`}
                      aria-hidden="true"
                    />
                    <span>{bookmarked ? LABELS.savedAction : LABELS.saveAction}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      copied
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </>
                    )}
                  </button>

                  {uid && question.userId === uid && (
                    <button
                      type="button"
                      onClick={handleDeleteQuestion}
                      aria-label="Delete question"
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}
                </div>
              </div>
              {translateError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {translateError}
                </p>
              )}
            </div>

            {/* Quovra AI Streaming Answer */}
            <AiAnswerPanel questionId={question._id} />

            {/* AI Discussion Summary (shown when 2+ replies exist) */}
            <ThreadSummary
              questionId={question._id}
              replyCount={question.answer?.length ?? 0}
            />

            {/* Replies */}
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-zinc-900">
                {question.answer?.length ?? 0}{" "}
                {(question.answer?.length ?? 0) === 1 ? "Reply" : "Replies"}
              </h2>

              <div className="space-y-3">
                {(question.answer ?? []).map((ans) => {
                  const isAiReply = ans.userAnswered === "Quovra AI";
                  return (
                  <div
                    key={ans._id}
                    className={`rounded-2xl border p-5 space-y-3 ${
                      isAiReply
                        ? "border-indigo-200 bg-indigo-50/40"
                        : "border-zinc-200 bg-white"
                    }`}
                  >
                    {isAiReply && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-qovra" />
                        AI-generated response
                      </div>
                    )}
                    {isAiReply ? (
                      <MarkdownText content={ans.answerBody} />
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                        {ans.answerBody}
                      </p>
                    )}
                    <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5 text-xs text-zinc-500">
                      <span>
                        {ans.userId ? (
                          <Link
                            href={`/users/${ans.userId}`}
                            className="font-medium text-zinc-800 hover:text-indigo-600"
                          >
                            {ans.userAnswered}
                          </Link>
                        ) : (
                          <span className="font-medium text-zinc-800">{ans.userAnswered}</span>
                        )}{" "}
                        · {formatTimeAgo(ans.answeredOn)}
                      </span>
                      {uid && ans.userId === uid && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAnswer(ans._id)}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </section>

            {/* Post Reply */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">Add a reply</h3>
              <form onSubmit={handlePostAnswer} className="space-y-2.5">
                <SmartTextarea
                  rows={4}
                  value={answerBody}
                  maxLength={LIMITS.maxReplyChars}
                  onChange={setAnswerBody}
                  placeholder="Write a clear, helpful reply..."
                  assistAction="polish_reply"
                  contextTitle={question.questionTitle}
                  contextTopics={question.questionTags}
                  footerRight={
                    <button
                      type="submit"
                      disabled={submitting || !answerBody.trim()}
                      className="inline-flex items-center rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                    >
                      {submitting ? "Posting…" : "Post Reply"}
                    </button>
                  }
                />

                {replyError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {replyError}
                  </p>
                )}
              </form>
            </section>
          </>
        )}
      </div>
  );
}
