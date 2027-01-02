import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";
import { FeedSkeleton } from "@/components/Skeletons";

export const metadata: Metadata = {
  title: "Creative Writing",
  description: "Discover poems, short stories, and creative pieces shared by members of the Quovra community.",
  alternates: { canonical: "/creative" },
};

export default function CreativePage() {
  return (
    <Suspense fallback={<div className="min-w-0 flex-1 space-y-4"><h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Creative Writing</h1><FeedSkeleton count={3} /></div>}>
      <PostsFeed heading="Creative Writing" defaultTypeFilter="poem" />
    </Suspense>
  );
}
