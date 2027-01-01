import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET() {
  const now = new Date().toISOString();
  let slugs: string[] = [];

  try {
    await connectDB();
    const posts = await Question.find({}).select("questionTags").lean();
    const set = new Set<string>();
    for (const post of posts) {
      for (const tag of post.questionTags ?? []) {
        const clean = tag.trim().toLowerCase();
        if (clean) set.add(clean);
      }
    }
    slugs = Array.from(set).sort();
  } catch {
    slugs = [];
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${slugs
  .map(
    (slug) => `  <url>
    <loc>${escapeXml(`${SITE_URL}/topics/${encodeURIComponent(slug)}`)}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
