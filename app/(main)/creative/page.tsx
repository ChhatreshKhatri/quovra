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
    <Suspense fallback={<div className="flex-1 text-sm text-zinc-500">Loading...</div>}>
      <PostsFeed heading="Creative Writing" defaultTypeFilter="poem" />
    </Suspense>
  );
}
