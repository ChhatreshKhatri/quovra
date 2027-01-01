import { Suspense } from "react";
import { Sidebar } from "@/components/Sidebar";
import { QuestionsFeed } from "@/components/QuestionsFeed";

export default function DiscussionsPage() {
  return (
    <main className="mx-auto flex max-w-6xl gap-8 px-4 py-8">
      <Sidebar />
      <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
        <QuestionsFeed heading="Discussions" defaultTypeFilter="discussion" />
      </Suspense>
    </main>
  );
}
