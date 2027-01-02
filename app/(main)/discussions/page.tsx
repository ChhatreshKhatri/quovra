import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";
import { FeedSkeleton } from "@/components/Skeletons";

export const metadata: Metadata = {
  title: "Discussions",
  description: "Join open-ended community discussions, share perspectives, and explore diverse viewpoints on Quovra.",
  alternates: { canonical: "/discussions" },
};

export default function DiscussionsPage() {
  return (
    <Suspense fallback={<div className="min-w-0 flex-1 space-y-4"><h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Discussions</h1><FeedSkeleton count={3} /></div>}>
      <PostsFeed heading="Discussions" defaultTypeFilter="discussion" />
    </Suspense>
  );
}
