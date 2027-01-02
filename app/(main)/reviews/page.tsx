import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Read honest reviews, pros, cons, and hands-on experiences shared by the Quovra community.",
  alternates: { canonical: "/reviews" },
};

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div className="min-w-0 flex-1 space-y-4"><h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Reviews</h1><div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" /></div>}>
      <PostsFeed heading="Reviews" defaultTypeFilter="review" />
    </Suspense>
  );
}
