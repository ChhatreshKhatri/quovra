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
    <Suspense fallback={<div className="min-w-0 flex-1 space-y-4"><h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Questions</h1><div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" /></div>}>
      <PostsFeed heading="Questions" defaultTypeFilter="question" />
    </Suspense>
  );
}
