import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/questions`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/discussions`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/articles`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/guides`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/reviews`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/creative`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/topics`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/ask`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
