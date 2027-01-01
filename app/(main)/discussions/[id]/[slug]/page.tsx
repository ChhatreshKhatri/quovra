import type { Metadata } from "next";
import { PostDetailClient } from "@/components/PostDetailClient";
import { buildPostMetadata } from "@/lib/postMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; slug: string }>;
}): Promise<Metadata> {
  return buildPostMetadata((await params).id);
}

export default function DiscussionDetailSlugPage() {
  return <PostDetailClient />;
}
