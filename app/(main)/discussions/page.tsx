import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Discussions",
  description: "Join open-ended community discussions, share perspectives, and explore diverse viewpoints on Quovra.",
  alternates: { canonical: "/discussions" },
};

export default function DiscussionsPage() {
  return (
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Discussions" defaultTypeFilter="discussion" />
    </Suspense>
  );
}
