import type { Metadata } from "next";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";
import { getPostUrl } from "@/lib/slug";

export async function buildPostMetadata(id: string): Promise<Metadata> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { title: "Post not found" };
  }

  try {
    await connectDB();
    const post = await Question.findById(id)
      .select("questionTitle questionBody questionTags userPosted postType")
      .lean();

    if (!post) {
      return { title: "Post not found" };
    }

    const title = post.questionTitle;
    const description = post.questionBody.replace(/\s+/g, " ").trim().slice(0, 155);
    const canonical = getPostUrl(id, title, post.postType);

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title: `${title} · Quovra`,
        description,
        url: canonical,
        type: "article",
        authors: post.userPosted ? [post.userPosted] : undefined,
        tags: post.questionTags ?? undefined,
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} · Quovra`,
        description,
      },
    };
  } catch {
    return { title: "Post · Quovra" };
  }
}
