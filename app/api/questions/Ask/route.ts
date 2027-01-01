import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { Question } from "@/lib/models/Question";
import { moderateContent } from "@/lib/moderation";
import { isValidPostType } from "@/lib/postTypes";
import { isValidLanguageCode } from "@/lib/languages";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const questionTitle = String(body?.questionTitle ?? "").trim();
    const questionBody = String(body?.questionBody ?? "").trim();
    const userPosted = String(body?.userPosted ?? "").trim();
    const questionTags: string[] = Array.isArray(body?.questionTags)
      ? body.questionTags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const postType = isValidPostType(body?.postType) ? body.postType : "question";
    const language = isValidLanguageCode(body?.language)
      ? body.language.trim().toLowerCase()
      : "en";

    if (!questionTitle || !questionBody || questionTags.length === 0 || !userPosted) {
      return NextResponse.json(
        { message: "Title, body, and at least one topic are required." },
        { status: 400 }
      );
    }

    const mod = await moderateContent({
      "question title": questionTitle,
      "question details": questionBody,
      topics: questionTags.join(", "),
      "display name": userPosted,
    });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    await connectDB();
    const created = await Question.create({
      questionTitle,
      questionBody,
      questionTags,
      userPosted,
      userId,
      postType,
      language,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Couldn't post your question right now. Please try again.",
      "AskQuestion error"
    );
  }
}
