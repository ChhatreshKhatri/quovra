"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  Mic,
  MicOff,
  Pencil,
  Quote,
  Sparkles,
} from "lucide-react";
import { MarkdownText } from "./MarkdownText";
import { useAuth } from "./AuthProvider";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

interface SmartTextareaProps {
  id?: string;
  rows?: number;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  assistAction?: "improve_clarity" | "polish_reply";
  contextTitle?: string;
  contextTopics?: string[];
  className?: string;
  showPolish?: boolean;
  showPreview?: boolean;
  showCount?: boolean;
  footerRight?: ReactNode;
  maxLength?: number;
}

export function SmartTextarea({
  id,
  rows = 4,
  value,
  onChange,
  placeholder,
  assistAction = "polish_reply",
  contextTitle = "",
  contextTopics,
  className = "",
  showPolish = true,
  showPreview = true,
  showCount = true,
  footerRight,
  maxLength,
}: SmartTextareaProps) {
  const { session } = useAuth();
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const applyFormat = (before: string, after: string, fallback: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallback}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  useEffect(() => {
    const win = window as WindowWithSpeech;
    const supported = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    // Defer state update to satisfy react-hooks/set-state-in-effect
    const timer = setTimeout(() => setVoiceSupported(supported), 0);
    return () => {
      clearTimeout(timer);
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoice = () => {
    setError(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as WindowWithSpeech;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? "";
      }
      const clean = transcript.trim();
      if (clean) {
        const next = value.trim() ? `${value.trimEnd()} ${clean}` : clean;
        onChange(next);
      }
    };

    recognition.onerror = () => {
      setListening(false);
      setError("Microphone access denied or unavailable.");
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setError("Could not start voice input.");
    }
  };

  const handlePolish = async () => {
    if (value.trim().length < 15) return;
    if (!session) {
      setError("Please sign in to polish text with Quovra AI.");
      return;
    }
    setPolishing(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          action: assistAction,
          title: contextTitle,
          body: value.trim(),
          ...(contextTopics?.length ? { topics: contextTopics } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Could not polish text.");
        return;
      }
      if (data?.suggestion) setSuggestion(data.suggestion);
    } catch {
      setError("Network error while contacting Quovra AI.");
    } finally {
      setPolishing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      applyFormat("**", "**", "bold text");
    } else if (key === "i") {
      e.preventDefault();
      applyFormat("*", "*", "italic text");
    } else if (key === "k") {
      e.preventDefault();
      applyFormat("[", "](https://)", "link text");
    }
  };

  const canPolish = showPolish && value.trim().length >= 15;

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-2.5 py-1.5">
          {mode === "write" ? (
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: "Bold (Ctrl+B)", Icon: Bold, before: "**", after: "**", fallback: "bold text" },
                { label: "Italic (Ctrl+I)", Icon: Italic, before: "*", after: "*", fallback: "italic text" },
                { label: "Heading", Icon: Heading2, before: "\n## ", after: "", fallback: "Heading" },
                { label: "Quote", Icon: Quote, before: "\n> ", after: "", fallback: "Quote" },
                { label: "List", Icon: List, before: "\n- ", after: "", fallback: "List item" },
                { label: "Code", Icon: Code, before: "`", after: "`", fallback: "code" },
                { label: "Link (Ctrl+K)", Icon: LinkIcon, before: "[", after: "](https://)", fallback: "link text" },
              ].map(({ label, Icon, before, after, fallback }) => (
                <button
                  key={label}
                  type="button"
                  title={label}
                  aria-label={`Format ${label}`}
                  onClick={() => applyFormat(before, after, fallback)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-indigo-700 hover:shadow-xs transition cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-medium text-indigo-700">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Markdown preview</span>
            </span>
          )}
          <span className="hidden sm:inline pr-1 text-[11px] text-slate-400">
            Markdown supported
          </span>
        </div>

        {showPreview && mode === "preview" ? (
          <div className="min-h-[96px] px-3.5 py-3 text-sm text-slate-700">
            {value.trim() ? (
              <MarkdownText content={value} />
            ) : (
              <p className="text-xs text-slate-400">Nothing to preview yet.</p>
            )}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            id={id}
            rows={rows}
            value={value}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`block w-full resize-y bg-transparent px-3.5 py-3 text-sm leading-relaxed outline-none placeholder:text-slate-400 ${className}`}
          />
        )}

        {/* Unified bottom toolbar: Write | Preview right before Voice & Polish with AI */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {showPreview && (
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setMode("write")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                    mode === "write"
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>Write</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("preview")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                    mode === "preview"
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>
            )}

            {voiceSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? "Stop voice input" : "Start voice input"}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  listening
                    ? "bg-red-500 text-white animate-pulse"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {listening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listening… Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                    <span>Voice</span>
                  </>
                )}
              </button>
            )}

            {showPolish && (
              <button
                type="button"
                disabled={polishing || !canPolish}
                onClick={handlePolish}
                aria-label="Polish text with Quovra AI"
                title={
                  canPolish
                    ? "Polish wording with Quovra AI"
                    : "Write at least 15 characters to polish"
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-indigo-700 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Sparkles
                  className={`h-3.5 w-3.5 ${polishing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{polishing ? "Polishing…" : "Polish with AI"}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
            {!footerRight && (
              <span className="hidden sm:inline">
                {showPolish && !canPolish ? "15+ chars to polish" : "Review before applying"}
              </span>
            )}
            {showCount && maxLength ? (
              <span
                className={`tabular-nums ${
                  value.length >= maxLength ? "text-red-600 font-medium" : ""
                }`}
              >
                {value.length.toLocaleString()}/{maxLength.toLocaleString()}
              </span>
            ) : null}
            {footerRight}
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {suggestion && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-2 text-xs">
          <p className="font-semibold text-indigo-700">✨ Polished suggestion</p>
          <MarkdownText content={suggestion} />
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onChange(suggestion);
                setSuggestion(null);
              }}
              className="rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Apply suggestion
            </button>
            <button
              type="button"
              disabled={polishing}
              onClick={handlePolish}
              className="text-[11px] font-medium text-indigo-700 hover:underline disabled:opacity-50 cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => setSuggestion(null)}
              className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
