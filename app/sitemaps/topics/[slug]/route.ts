import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";
import { getPostUrl } from "@/lib/slug";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const topicSlug = decodeURIComponent(rawSlug).replace(/\.xml$/i, "").trim().toLowerCase();
  const now = new Date().toISOString();
  let entries: { loc: string; lastmod: string }[] = [];

  try {
    await connectDB();
    const posts = await Question.find({
      questionTags: { $regex: new RegExp(`^${topicSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    })
      .select("_id questionTitle postType askedOn")
      .sort({ askedOn: -1 })
      .limit(1000)
      .lean();

    entries = posts.map((post) => ({
      loc: `${SITE_URL}${getPostUrl(post._id.toString(), post.questionTitle, post.postType)}`,
      lastmod: post.askedOn ? new Date(post.askedOn).toISOString() : now,
    }));
  } catch {
    entries = [];
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (item) => `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <lastmod>${item.lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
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
