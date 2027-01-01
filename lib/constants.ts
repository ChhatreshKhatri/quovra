/**
 * Shared routes, UI labels, and limits so naming stays consistent across Quovra.
 */
export const ROUTES = {
  home: "/",
  explore: "/explore",
  search: "/search",
  topics: "/topics",
  saved: "/saved",
  create: "/ask",
  questions: "/questions",
  discussions: "/discussions",
  articles: "/articles",
  guides: "/guides",
  reviews: "/reviews",
  creative: "/creative",
  howItWorks: "/how-it-works",
  auth: "/auth",
  terms: "/terms",
  privacy: "/privacy",
} as const;

export const LABELS = {
  saved: "Saved",
  savedEmptyTitle: "No saved posts yet",
  savedEmptyHint: "Tap Save on any post to keep it here for later.",
  savedLocalHint: "Saved posts are stored in this browser for quick reading later.",
  saveAction: "Save",
  savedAction: "Saved",
  removeSaved: "Remove from saved",
} as const;

export const LIMITS = {
  maxPostTopics: 5,
  maxProfileTopics: 8,
  maxTitleChars: 180,
  maxBodyChars: 10_000,
  maxReplyChars: 5_000,
  maxTopicChars: 40,
  maxSlugChars: 70,
  minTitlePolishChars: 5,
  minBodyPolishChars: 15,
} as const;

export const STARTER_TOPICS = [
  "web-development",
  "ai-tools",
  "nextjs",
  "career-growth",
] as const;
