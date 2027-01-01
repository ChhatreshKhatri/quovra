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
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Reviews" defaultTypeFilter="review" />
    </Suspense>
  );
}
