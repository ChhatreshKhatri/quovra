import Link from "next/link";
import { Star } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { QuestionItem } from "@/types";
import { getPostTypeMeta, estimateReadTime } from "@/lib/postTypes";
import { getPostUrl } from "@/lib/slug";
import { formatTimeAgo } from "@/lib/time";
import { formatCompact } from "@/lib/format";

export function PostCard({ post: question }: { post: QuestionItem }) {
  const score = (question.upVote?.length ?? 0) - (question.downVote?.length ?? 0);
  const answers = question.noOfAnswers ?? question.answer?.length ?? 0;
  const isGuide = Boolean(question.pinned && question.isOfficial);
  const postTypeMeta = getPostTypeMeta(question.postType);
  const isQuestion = postTypeMeta.value === "question";

  return (
    <article className="group relative rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/80 hover:shadow-[0_12px_32px_-12px_rgba(79,70,229,0.22)] active:translate-y-0">
      {/* Stretched overlay link makes the entire card clickable */}
      <Link
        href={getPostUrl(question._id, question.questionTitle, question.postType)}
        aria-label={question.questionTitle}
        className="absolute inset-0 rounded-2xl z-0"
      />

      <div className="relative z-10 pointer-events-none space-y-2.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2 text-[11px] sm:text-xs text-slate-500">
            {question.isOfficial ? (
              <BrandLogo size={20} alt="Quovra Team" className="shrink-0 rounded-md" />
            ) : (
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-qovra text-[10px] font-bold text-white">
                {question.userPosted.charAt(0).toUpperCase()}
              </span>
            )}
            {question.userId ? (
              <Link
                href={`/users/${question.userId}`}
                className="pointer-events-auto truncate font-medium text-slate-800 hover:text-indigo-600 transition"
              >
                {question.userPosted}
              </Link>
            ) : (
              <span className="truncate font-medium text-slate-800">{question.userPosted}</span>
            )}
            {question.isOfficial && (
              <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 sm:px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
                Official
              </span>
            )}
            <span className="text-slate-300">·</span>
            <span className="shrink-0">{formatTimeAgo(question.askedOn)}</span>
            {!isQuestion && (
              <span className="hidden sm:inline-flex items-center gap-2 shrink-0">
                <span className="text-slate-300">·</span>
                <span>{estimateReadTime(question.questionBody)}</span>
              </span>
            )}
          </div>

          <div className="shrink-0">
            {isGuide ? (
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
                Guide
              </span>
            ) : !isQuestion ? (
              <div className="flex items-center gap-1.5">
                {postTypeMeta.value === "review" && question.rating && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200/70">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{question.rating}/5</span>
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${postTypeMeta.badgeClass}`}
                >
                  {postTypeMeta.label}
                </span>
              </div>
            ) : answers > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Answered
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                Unanswered
              </span>
            )}
          </div>
        </div>

        <h3 className="text-[15.5px] sm:text-[17px] font-bold tracking-tight text-slate-900 group-hover:text-indigo-600 transition leading-snug">
          {question.questionTitle}
        </h3>

        <p className="line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {question.questionBody}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-2 border-t border-slate-100">
          <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar">
            {question.questionTags.map((tag) => (
              <Link
                key={tag}
                href={`/topics/${encodeURIComponent(tag)}`}
                className="pointer-events-auto shrink-0 rounded-full bg-slate-100/90 px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-medium text-slate-600 hover:bg-qovra hover:text-white transition"
              >
                #{tag}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[11px] sm:text-xs font-medium">
            {score !== 0 && (
              <span className="rounded-full bg-slate-50 px-2.5 py-0.5 text-slate-600 ring-1 ring-inset ring-slate-200/80">
                {formatCompact(score)} {Math.abs(score) === 1 ? "vote" : "votes"}
              </span>
            )}
            {answers > 0 ? (
              <span className="rounded-full bg-slate-50 px-2.5 py-0.5 text-slate-600 ring-1 ring-inset ring-slate-200/80">
                {formatCompact(answers)}{" "}
                {isQuestion
                  ? answers === 1
                    ? "answer"
                    : "answers"
                  : answers === 1
                    ? "comment"
                    : "comments"}
              </span>
            ) : !isGuide ? (
              <span className="whitespace-nowrap font-semibold text-indigo-600 group-hover:translate-x-0.5 transition">
                {postTypeMeta.ctaLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
