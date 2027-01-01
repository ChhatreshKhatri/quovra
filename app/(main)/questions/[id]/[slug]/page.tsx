import type { Metadata } from "next";
import { PostDetailClient } from "@/components/PostDetailClient";
import { buildPostMetadata } from "@/lib/postMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; slug: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return buildPostMetadata(id);
}

export default function QuestionDetailSlugPage() {
  return <PostDetailClient />;
}
