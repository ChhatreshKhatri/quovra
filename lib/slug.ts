import { LIMITS } from "./constants";
import type { PostType } from "./postTypes";

const POST_TYPE_BASE_PATH: Record<PostType, string> = {
  question: "/questions",
  discussion: "/discussions",
  blog: "/articles",
  guide: "/guides",
  review: "/reviews",
  poem: "/creative",
};

/**
 * Converts a post title into a short, URL-safe, SEO-friendly slug.
 * Truncates gracefully on a word boundary so slugs never end mid-word.
 */
export function slugify(text: string, maxLength = LIMITS.maxSlugChars): string {
  const cleaned = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, maxLength);
  const lastHyphen = sliced.lastIndexOf("-");
  const trimmed = lastHyphen > 20 ? sliced.slice(0, lastHyphen) : sliced;
  return trimmed.replace(/^-+|-+$/g, "");
}

/**
 * Returns the canonical URL path for any post based on its type:
 * e.g. `/guides/[id]/[slug]`, `/articles/[id]/[slug]`, `/questions/[id]/[slug]`.
 */
export function getPostUrl(
  id: string,
  title?: string | null,
  postType?: PostType | string | null
): string {
  const base =
    postType && postType in POST_TYPE_BASE_PATH
      ? POST_TYPE_BASE_PATH[postType as PostType]
      : "/questions";
  const slug = title ? slugify(title) : "";
  return slug ? `${base}/${id}/${slug}` : `${base}/${id}`;
}
