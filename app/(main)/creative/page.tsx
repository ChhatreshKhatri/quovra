import type { Metadata } from "next";
import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export const metadata: Metadata = {
  title: "Creative Writing",
  description: "Discover poems, short stories, and creative pieces shared by members of the Quovra community.",
  alternates: { canonical: "/creative" },
};

export default function CreativePage() {
  return (
    <Suspense fallback={<div className="min-w-0 flex-1 space-y-4"><h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Creative Writing</h1><div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" /></div>}>
      <PostsFeed heading="Creative Writing" defaultTypeFilter="poem" />
    </Suspense>
  );
}
