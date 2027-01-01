import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Articles",
  description: "Read articles, essays, and deep dives written by members of the Quovra community.",
  alternates: { canonical: "/articles" },
};

export default function ArticlesPage() {
  return (
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Articles" defaultTypeFilter="blog" />
    </Suspense>
  );
}
