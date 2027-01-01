const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

const STATIC_PAGES = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/explore", changefreq: "daily", priority: "0.9" },
  { path: "/questions", changefreq: "hourly", priority: "0.9" },
  { path: "/discussions", changefreq: "daily", priority: "0.85" },
  { path: "/articles", changefreq: "daily", priority: "0.85" },
  { path: "/guides", changefreq: "daily", priority: "0.85" },
  { path: "/reviews", changefreq: "daily", priority: "0.85" },
  { path: "/creative", changefreq: "daily", priority: "0.85" },
  { path: "/topics", changefreq: "daily", priority: "0.8" },
  { path: "/how-it-works", changefreq: "monthly", priority: "0.7" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
];

export async function GET() {
  const now = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${STATIC_PAGES.map(
  (p) => `  <url>
    <loc>${SITE_URL}${p.path}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
