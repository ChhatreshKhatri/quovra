import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Guides",
  description: "Explore practical step-by-step guides and tutorials shared on Quovra.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Guides" defaultTypeFilter="guide" />
    </Suspense>
  );
}
