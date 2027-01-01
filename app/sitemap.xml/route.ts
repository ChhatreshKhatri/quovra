import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET() {
  const now = new Date().toISOString();
  const sitemaps: string[] = [
    `${SITE_URL}/sitemaps/pages.xml`,
    `${SITE_URL}/sitemaps/topics.xml`,
  ];

  // Add one dedicated sitemap per topic
  try {
    await connectDB();
    const posts = await Question.find({}).select("questionTags").lean();
    const topicSet = new Set<string>();
    for (const post of posts) {
      for (const tag of post.questionTags ?? []) {
        const clean = tag.trim().toLowerCase();
        if (clean) topicSet.add(clean);
      }
    }
    for (const slug of Array.from(topicSet).sort()) {
      sitemaps.push(`${SITE_URL}/sitemaps/topics/${encodeURIComponent(slug)}.xml`);
    }
  } catch {
    // Graceful fallback: still serve static & topics index sitemaps
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (loc) => `  <sitemap>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  )
  .join("\n")}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
