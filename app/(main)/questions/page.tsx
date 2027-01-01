import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Questions",
  description: "Browse community questions and get human answers alongside streaming Quovra AI insights.",
  alternates: { canonical: "/questions" },
};

export default function QuestionsPage() {
  return (
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Questions" defaultTypeFilter="question" />
    </Suspense>
  );
}
