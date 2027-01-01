import { Suspense } from "react";
import { PostsFeed } from "@/components/PostsFeed";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="flex-1 text-sm text-slate-500">Loading...</div>}>
      <PostsFeed heading="Community feed" showHero showRightRail />
    </Suspense>
  );
}
