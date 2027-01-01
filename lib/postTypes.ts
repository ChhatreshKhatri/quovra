export type PostType =
  | "question"
  | "discussion"
  | "blog"
  | "guide"
  | "review"
  | "poem";

export interface PostTypeMeta {
  value: PostType;
  label: string;
  pluralLabel: string;
  badgeClass: string;
  titlePlaceholder: string;
  bodyPlaceholder: string;
  submitLabel: string;
  ctaLabel: string;
}

export const POST_TYPES: PostTypeMeta[] = [
  {
    value: "question",
    label: "Question",
    pluralLabel: "Questions",
    badgeClass: "bg-indigo-50 text-indigo-700",
    titlePlaceholder: "e.g. Which notes app syncs across Android, iOS, and Windows?",
    bodyPlaceholder: "Share context, what you tried, and what you expected...",
    submitLabel: "Publish question",
    ctaLabel: "Be the first to answer →",
  },
  {
    value: "discussion",
    label: "Discussion",
    pluralLabel: "Discussions",
    badgeClass: "bg-sky-50 text-sky-700",
    titlePlaceholder: "e.g. What makes an online community genuinely useful?",
    bodyPlaceholder: "Start the conversation with your perspective or prompt...",
    submitLabel: "Start discussion",
    ctaLabel: "Join the discussion →",
  },
  {
    value: "blog",
    label: "Article",
    pluralLabel: "Articles",
    badgeClass: "bg-violet-50 text-violet-700",
    titlePlaceholder: "e.g. Lessons learned from migrating to Next.js App Router",
    bodyPlaceholder: "Write your article, story, or insights using Markdown...",
    submitLabel: "Publish article",
    ctaLabel: "Read article →",
  },
  {
    value: "guide",
    label: "Guide",
    pluralLabel: "Guides",
    badgeClass: "bg-emerald-50 text-emerald-700",
    titlePlaceholder: "e.g. A beginner's guide to clean API error handling",
    bodyPlaceholder: "Share clear steps, examples, and tips using Markdown...",
    submitLabel: "Publish guide",
    ctaLabel: "Read guide →",
  },
  {
    value: "review",
    label: "Review",
    pluralLabel: "Reviews",
    badgeClass: "bg-amber-50 text-amber-800",
    titlePlaceholder: "e.g. Honest review after 30 days with Raycast",
    bodyPlaceholder: "Share pros, cons, who it's for, and your final verdict...",
    submitLabel: "Publish review",
    ctaLabel: "Read review →",
  },
  {
    value: "poem",
    label: "Creative",
    pluralLabel: "Creative",
    badgeClass: "bg-rose-50 text-rose-700",
    titlePlaceholder: "e.g. The Silence Between Stars",
    bodyPlaceholder: "Write your poem, short story, or creative piece (line breaks preserved)...",
    submitLabel: "Publish piece",
    ctaLabel: "Read piece →",
  },
];

export const POST_TYPE_MAP: Record<PostType, PostTypeMeta> = Object.fromEntries(
  POST_TYPES.map((t) => [t.value, t])
) as Record<PostType, PostTypeMeta>;

export function getPostTypeMeta(type?: string | null): PostTypeMeta {
  if (type && type in POST_TYPE_MAP) {
    return POST_TYPE_MAP[type as PostType];
  }
  return POST_TYPE_MAP.question;
}

export function isValidPostType(type: unknown): type is PostType {
  return typeof type === "string" && type in POST_TYPE_MAP;
}

export function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}
