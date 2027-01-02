import type { Metadata } from "next";
import { getTopicMeta } from "@/lib/topics";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug ?? "").trim().toLowerCase();
  const meta = getTopicMeta(decoded);
  const canonical = `/topics/${encodeURIComponent(decoded)}`;

  return {
    title: `${meta.name} Topic`,
    description: meta.description,
    alternates: { canonical },
    openGraph: {
      title: `${meta.name} · Quovra Topics`,
      description: meta.description,
      url: canonical,
      type: "website",
    },
  };
}

export default function TopicDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
