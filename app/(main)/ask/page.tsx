"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { SmartInput } from "@/components/SmartInput";
import { SmartTextarea } from "@/components/SmartTextarea";
import { useAuth } from "@/components/AuthProvider";
import { POST_TYPES, getPostTypeMeta, isValidPostType, type PostType } from "@/lib/postTypes";
import { getPostUrl } from "@/lib/slug";
import { SUPPORTED_LANGUAGES, isValidLanguageCode } from "@/lib/languages";
import type { QuestionItem } from "@/types";

const DRAFT_KEY = "quovra-ask-draft";
const STARTER_TOPICS = [
  "web-development",
  "ai-tools",
  "ai-development",
  "nextjs",
  "programming",
  "apps",
  "productivity",
  "community",
  "career-growth",
];

function renderPreview(text: string) {
  if (!text.trim()) {
    return <p className="text-sm text-slate-400">Nothing to preview yet.</p>;
  }
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, i) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const lines = part.slice(3, -3).split("\n");
      const firstLine = lines[0]?.trim() ?? "";
      const hasLang = /^[a-zA-Z0-9+#-]+$/.test(firstLine);
      const code = (hasLang ? lines.slice(1) : lines).join("\n").trim();
      return (
        <pre
          key={i}
          className="my-2 overflow-x-auto rounded-xl bg-slate-950 p-3 text-xs font-mono text-slate-100"
        >
          <code>{code}</code>
        </pre>
      );
    }
    return (
      <span key={i} className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
        {part}
      </span>
    );
  });
}

function AskQuestionContent() {
  const { session, ready } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryType = searchParams.get("type");

  const [postType, setPostType] = useState<PostType>(
    isValidPostType(queryType) ? queryType : "question"
  );
  const [language, setLanguage] = useState("en");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [topicQuery, setTopicQuery] = useState("");
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [draftSaved, setDraftSaved] = useState(false);

  const postTypeMeta = getPostTypeMeta(postType);

  const [existingQuestions, setExistingQuestions] = useState<QuestionItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Optional AI writing assistance state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState<"improve_title" | "suggest_topics" | "improve_clarity" | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiTitleSuggestion, setAiTitleSuggestion] = useState<string | null>(null);
  const [aiBodySuggestion, setAiBodySuggestion] = useState<string | null>(null);
  const [aiTopicSuggestions, setAiTopicSuggestions] = useState<string[]>([]);
  const [manualSimilar, setManualSimilar] = useState<QuestionItem[] | null>(null);

  const canImproveTitle = title.trim().length >= 5;
  const canImproveClarity = body.trim().length >= 15;
  const canSuggestTopics = title.trim().length >= 4 || body.trim().length >= 10;
  const canFindSimilar = title.trim().length >= 4;

  // Load saved draft + existing questions for similar-thread & topic autocomplete
  useEffect(() => {
    const restoreTimer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            postType?: string;
            language?: string;
            title?: string;
            body?: string;
            topics?: string[];
          };
          if (isValidPostType(parsed.postType) && !isValidPostType(queryType)) {
            setPostType(parsed.postType);
          }
          if (isValidLanguageCode(parsed.language)) setLanguage(parsed.language);
          if (parsed.title) setTitle(parsed.title);
          if (parsed.body) setBody(parsed.body);
          if (Array.isArray(parsed.topics)) setSelectedTopics(parsed.topics.slice(0, 5));
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);

    fetch("/api/questions/get", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setExistingQuestions(Array.isArray(data) ? data : []))
      .catch(() => {});

    return () => clearTimeout(restoreTimer);
  }, [queryType]);

  // Debounced autosave — only marks draftSaved true after storage write succeeds
  useEffect(() => {
    if (!hydrated) return;
    if (!title && !body && selectedTopics.length === 0) return;

    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ postType, language, title, body, topics: selectedTopics })
        );
        setDraftSaved(true);
      } catch {
        setDraftSaved(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [hydrated, postType, language, title, body, selectedTopics]);

  const allTopics = useMemo(() => {
    const set = new Set<string>(STARTER_TOPICS);
    for (const q of existingQuestions) {
      for (const t of q.questionTags ?? []) {
        const clean = t.trim().toLowerCase();
        if (clean) set.add(clean);
      }
    }
    return Array.from(set).sort();
  }, [existingQuestions]);

  const runFindSimilar = () => {
    setAiError(null);
    const words = title
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    if (words.length === 0) {
      setManualSimilar([]);
      return;
    }
    const matches = existingQuestions
      .map((q) => {
        const hay = `${q.questionTitle} ${(q.questionTags ?? []).join(" ")}`.toLowerCase();
        const score = words.filter((w) => hay.includes(w)).length;
        return score > 0 ? { q, score } : null;
      })
      .filter((x): x is { q: QuestionItem; score: number } => x !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.q);
    setManualSimilar(matches);
  };

  const runAiAssist = async (action: "improve_title" | "suggest_topics" | "improve_clarity") => {
    setAiError(null);
    setAiBusy(action);
    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({
          title,
          body,
          topics: selectedTopics,
          availableTopics: allTopics,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data?.message ?? "AI assistant could not generate a suggestion.");
        return;
      }
      if (action === "improve_title" && data.suggestion) {
        setAiTitleSuggestion(data.suggestion);
      } else if (action === "improve_clarity" && data.suggestion) {
        setAiBodySuggestion(data.suggestion);
      } else if (action === "suggest_topics" && Array.isArray(data.topics)) {
        if (data.topics.length === 0) {
          setAiError("No new matching Quovra topics found — try adding more context.");
        }
        setAiTopicSuggestions(data.topics);
      }
    } catch {
      setAiError("Network error while contacting Quovra AI.");
    } finally {
      setAiBusy(null);
    }
  };

  const topicSuggestions = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    if (!q) return [];
    return allTopics
      .filter((t) => t.includes(q) && !selectedTopics.includes(t))
      .slice(0, 6);
  }, [allTopics, topicQuery, selectedTopics]);

  const similarQuestions = useMemo(() => {
    const words = title
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    if (words.length === 0) return [];
    return existingQuestions
      .map((q) => {
        const hay = q.questionTitle.toLowerCase();
        const matches = words.filter((w) => hay.includes(w)).length;
        return matches > 0 ? { q, matches } : null;
      })
      .filter((x): x is { q: QuestionItem; matches: number } => x !== null)
      .sort((a, b) => b.matches - a.matches)
      .slice(0, 2)
      .map((x) => x.q);
  }, [title, existingQuestions]);

  const addTopic = (raw: string) => {
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/\s+/g, "-");
    if (!clean || selectedTopics.includes(clean) || selectedTopics.length >= 5) return;
    setSelectedTopics((prev) => [...prev, clean]);
    setTopicQuery("");
    setDraftSaved(false);
  };

  const removeTopic = (topic: string) => {
    setSelectedTopics((prev) => prev.filter((t) => t !== topic));
    setDraftSaved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!session) {
      router.push("/auth");
      return;
    }

    if (!title.trim() || !body.trim() || selectedTopics.length === 0) {
      setError("Please add a title, details, and at least one topic.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/questions/Ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          questionTitle: title.trim(),
          questionBody: body.trim(),
          questionTags: selectedTopics.slice(0, 5),
          userPosted: session.result.name,
          postType,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Failed to publish question.");
        return;
      }
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore storage errors
      }
      router.push(getPostUrl(data._id, data.questionTitle, data.postType));
    } catch {
      setError("Network error while publishing question.");
    } finally {
      setSubmitting(false);
    }
  };

  if (ready && !session) {
    return (
      <div className="mx-auto max-w-md flex-1 px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Sign in to start a thread
        </h1>
        <p className="text-sm text-slate-600">
          Create a free Quovra account to ask questions and share answers.
        </p>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-qovra px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition"
        >
          Sign in / Join
        </Link>
      </div>
    );
  }

  return (
      <div className="min-w-0 flex-1 space-y-5">
        <div className="space-y-1">
          <Link
            href="/questions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            ← Back to questions
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {postType === "question" ? "Ask a question" : `Share a ${postTypeMeta.label.toLowerCase()}`}
          </h1>
          <p className="text-sm text-slate-500">
            Ask questions, publish blogs, guides, reviews, poems, or start a discussion.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          {/* Post type + Language selector */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="block text-sm font-bold text-slate-900">Type</span>
              <div className="flex flex-wrap gap-1.5">
                {POST_TYPES.map((item) => {
                  const active = postType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setPostType(item.value);
                        setDraftSaved(false);
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-qovra text-white shadow-xs"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="post-language" className="block text-sm font-bold text-slate-900">
                Language
              </label>
              <select
                id="post-language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setDraftSaved(false);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title + similar question suggestions */}
          <div className="space-y-1.5">
            <label htmlFor="title" className="block text-sm font-bold text-slate-900">
              Title
            </label>
            <SmartInput
              id="title"
              value={title}
              onChange={(next) => {
                setTitle(next);
                setDraftSaved(false);
              }}
              placeholder={postTypeMeta.titlePlaceholder}
              contextBody={body}
              contextTopics={selectedTopics}
            />
            {similarQuestions.length > 0 && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
                <span className="font-semibold text-indigo-700">Similar discussions:</span>
                {similarQuestions.map((sq) => (
                  <Link
                    key={sq._id}
                    href={`/questions/${sq._id}`}
                    className="block truncate text-indigo-700 hover:underline"
                  >
                    → {sq.questionTitle}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Details editor with Write / Preview */}
          <div className="space-y-1.5">
            <span className="block text-sm font-bold text-slate-900">Details</span>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 transition">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditorTab("write")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      editorTab === "write"
                        ? "bg-white text-indigo-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab("preview")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      editorTab === "preview"
                        ? "bg-white text-indigo-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Preview
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">Markdown supported</span>
              </div>

              {editorTab === "write" ? (
                <div className="p-2">
                  <SmartTextarea
                    id="body"
                    rows={7}
                    value={body}
                    onChange={(next) => {
                      setBody(next);
                      setDraftSaved(false);
                    }}
                    placeholder={postTypeMeta.bodyPlaceholder}
                    assistAction="improve_clarity"
                    contextTitle={title}
                    contextTopics={selectedTopics}
                    className="resize-y border-0 bg-white focus:ring-0"
                  />
                </div>
              ) : (
                <div className="min-h-[168px] px-3.5 py-3">{renderPreview(body)}</div>
              )}
            </div>
          </div>

          {/* Searchable topic selector with removable chips */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="topic-input" className="text-sm font-bold text-slate-900">
                Topics <span className="font-normal text-slate-500">· up to 5</span>
              </label>
              <span className="text-xs text-slate-400">{selectedTopics.length}/5</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 transition">
              {selectedTopics.map((topic) => (
                <span
                  key={topic}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                >
                  #{topic}
                  <button
                    type="button"
                    aria-label={`Remove ${topic}`}
                    onClick={() => removeTopic(topic)}
                    className="text-indigo-500 hover:text-indigo-900 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}

              {selectedTopics.length < 5 && (
                <input
                  id="topic-input"
                  type="text"
                  value={topicQuery}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (/[\s,]/.test(raw)) {
                      const endsWithDelim = /[\s,]$/.test(raw);
                      const parts = raw.split(/[\s,]+/).filter(Boolean);
                      const toAdd = endsWithDelim ? parts : parts.slice(0, -1);
                      const remainder = endsWithDelim ? "" : (parts[parts.length - 1] ?? "");
                      if (toAdd.length > 0) {
                        setSelectedTopics((prev) => {
                          const next = [...prev];
                          for (const item of toAdd) {
                            const clean = item.trim().toLowerCase().replace(/^#+/, "");
                            if (clean && !next.includes(clean) && next.length < 5) {
                              next.push(clean);
                            }
                          }
                          return next;
                        });
                        setDraftSaved(false);
                      }
                      setTopicQuery(remainder);
                    } else {
                      setTopicQuery(raw);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === "," || e.key === " ") {
                      if (topicQuery.trim()) {
                        e.preventDefault();
                        addTopic(topicQuery);
                      } else if (e.key === " " || e.key === ",") {
                        e.preventDefault();
                      }
                    } else if (e.key === "Backspace" && !topicQuery && selectedTopics.length > 0) {
                      removeTopic(selectedTopics[selectedTopics.length - 1]);
                    }
                  }}
                  placeholder="+ Add topic (space or comma)"
                  className="min-w-[140px] flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Press Enter, Space, or comma to add a topic.
            </p>

            {topicSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {topicSuggestions.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => addTopic(topic)}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                  >
                    + #{topic}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional expandable AI writing assistant */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setAiOpen((v) => !v)}
              aria-expanded={aiOpen}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-indigo-50/80 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
                <span aria-hidden="true">✨</span>
                AI writing assistant
                <span className="font-normal text-indigo-600/80">· Optional</span>
              </span>
              <span className="text-[11px] font-medium text-indigo-600">
                {aiOpen ? "Hide ▲" : "Show ▼"}
              </span>
            </button>

            {aiOpen && (
              <div className="border-t border-indigo-100/80 px-4 py-3.5 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={aiBusy !== null || !canImproveTitle}
                    title={!canImproveTitle ? "Enter a title first (min 5 chars)" : undefined}
                    onClick={() => runAiAssist("improve_title")}
                    className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-[11px] font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    {aiBusy === "improve_title" ? "Improving…" : "✨ Improve title"}
                  </button>
                  <button
                    type="button"
                    disabled={aiBusy !== null || !canImproveClarity}
                    title={!canImproveClarity ? "Add details first (min 15 chars)" : undefined}
                    onClick={() => runAiAssist("improve_clarity")}
                    className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-[11px] font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    {aiBusy === "improve_clarity" ? "Polishing…" : "✨ Improve clarity"}
                  </button>
                  <button
                    type="button"
                    disabled={aiBusy !== null || !canSuggestTopics}
                    title={!canSuggestTopics ? "Add a title or details first" : undefined}
                    onClick={() => runAiAssist("suggest_topics")}
                    className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-[11px] font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    {aiBusy === "suggest_topics" ? "Suggesting…" : "✨ Suggest topics"}
                  </button>
                  <button
                    type="button"
                    disabled={!canFindSimilar}
                    title={!canFindSimilar ? "Enter a title first" : undefined}
                    onClick={runFindSimilar}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-slate-700 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    🔎 Similar questions
                  </button>
                </div>

                <p className="text-[11px] text-slate-500">
                  Uses Gemini for writing &amp; topic suggestions; similar questions use local search.
                  Nothing overwrites your draft without approval.
                </p>

                {aiError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                    {aiError}
                  </p>
                )}

                {aiTitleSuggestion && (
                  <div className="rounded-xl border border-indigo-100 bg-white p-3 space-y-2 text-xs">
                    <p className="font-semibold text-indigo-700">✨ Suggested title</p>
                    <p className="text-sm font-medium text-slate-900">{aiTitleSuggestion}</p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(aiTitleSuggestion);
                          setAiTitleSuggestion(null);
                          setDraftSaved(false);
                        }}
                        className="rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        Apply suggestion
                      </button>
                      <button
                        type="button"
                        disabled={aiBusy !== null}
                        onClick={() => runAiAssist("improve_title")}
                        className="text-[11px] font-medium text-indigo-700 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Try again
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiTitleSuggestion(null)}
                        className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {aiTopicSuggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-100 bg-white p-3 text-xs">
                    <span className="font-semibold text-indigo-700">Existing topics:</span>
                    {aiTopicSuggestions.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => {
                          addTopic(topic);
                          setAiTopicSuggestions((prev) => prev.filter((t) => t !== topic));
                        }}
                        className="rounded-full border border-indigo-200 bg-indigo-50/60 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white transition cursor-pointer"
                      >
                        + #{topic}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAiTopicSuggestions([])}
                      className="ml-auto text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {aiBodySuggestion && (
                  <div className="rounded-xl border border-indigo-100 bg-white p-3 space-y-2 text-xs">
                    <p className="font-semibold text-indigo-700">✨ Suggested clearer draft</p>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                      {aiBodySuggestion}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setBody(aiBodySuggestion);
                          setAiBodySuggestion(null);
                          setDraftSaved(false);
                        }}
                        className="rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        Apply suggestion
                      </button>
                      <button
                        type="button"
                        disabled={aiBusy !== null}
                        onClick={() => runAiAssist("improve_clarity")}
                        className="text-[11px] font-medium text-indigo-700 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Try again
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiBodySuggestion(null)}
                        className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {manualSimilar !== null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-slate-700">Similar questions</p>
                      <button
                        type="button"
                        onClick={() => setManualSimilar(null)}
                        className="text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                    {manualSimilar.length === 0 ? (
                      <p className="text-slate-500">
                        No similar questions found yet — yours looks new!
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {manualSimilar.map((sq) => (
                          <Link
                            key={sq._id}
                            href={`/questions/${sq._id}`}
                            target="_blank"
                            className="block truncate text-indigo-700 hover:underline"
                          >
                            → {sq.questionTitle}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-qovra px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "Publishing..." : postTypeMeta.submitLabel}
              </button>
              <Link href="/questions" className="text-sm text-slate-500 hover:text-slate-900">
                Cancel
              </Link>
            </div>

            {draftSaved && (
              <span className="text-xs font-medium text-emerald-600">
                ✓ Draft saved
              </span>
            )}
          </div>
        </form>
      </div>
  );
}

export default function AskQuestionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 flex-1 py-12 text-sm text-slate-500">
          Loading editor...
        </div>
      }
    >
      <AskQuestionContent />
    </Suspense>
  );
}
