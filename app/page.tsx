import { Suspense } from "react";
import { Sidebar } from "@/components/Sidebar";
import { QuestionsFeed } from "@/components/QuestionsFeed";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
      <Sidebar />
      <Suspense fallback={<div className="flex-1 text-sm text-slate-500">Loading...</div>}>
        <QuestionsFeed heading="Community feed" showHero showRightRail />
      </Suspense>
    </main>
  );
}
