import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 flex-1 space-y-4">
          <div className="rounded-2xl bg-qovra px-4 py-3.5 sm:px-6 sm:py-5 text-white">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Discover. Discuss. Connect.
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/90">
              Ask questions, publish articles, share stories, and explore insights powered by community and AI.
            </p>
          </div>
          <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <PostsFeed heading="Community feed" showHero showRightRail />
    </Suspense>
  );
}
