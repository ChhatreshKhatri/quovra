import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { Question } from "@/lib/models/Question";
import { moderateContent } from "@/lib/moderation";
import { isValidPostType } from "@/lib/postTypes";
import { isValidLanguageCode } from "@/lib/languages";
import { LIMITS } from "@/lib/constants";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`ask:${userId}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many posts submitted. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const questionTitle = String(body?.questionTitle ?? "").trim();
    const questionBody = String(body?.questionBody ?? "").trim();
    const userPosted = String(body?.userPosted ?? "").trim();
    const questionTags: string[] = Array.isArray(body?.questionTags)
      ? body.questionTags
          .map((t: unknown) => String(t).trim().slice(0, LIMITS.maxTopicChars))
          .filter(Boolean)
          .slice(0, LIMITS.maxPostTopics)
      : [];
    const postType = isValidPostType(body?.postType) ? body.postType : "question";
    const language = isValidLanguageCode(body?.language)
      ? body.language.trim().toLowerCase()
      : "en";
    const rawRating = Number(body?.rating);
    const rating =
      postType === "review" && Number.isInteger(rawRating) && rawRating >= 1 && rawRating <= 5
        ? rawRating
        : undefined;
    const rawCover = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const coverImage =
      postType === "blog" && /^https:\/\/.+/i.test(rawCover) && rawCover.length <= 500
        ? rawCover
        : undefined;

    if (!questionTitle || !questionBody || questionTags.length === 0 || !userPosted) {
      return NextResponse.json(
        { message: "Title, body, and at least one topic are required." },
        { status: 400 }
      );
    }

    if (questionTitle.length > LIMITS.maxTitleChars) {
      return NextResponse.json(
        { message: `Title must be ${LIMITS.maxTitleChars} characters or fewer.` },
        { status: 400 }
      );
    }

    if (questionBody.length > LIMITS.maxBodyChars) {
      return NextResponse.json(
        { message: `Details must be ${LIMITS.maxBodyChars.toLocaleString()} characters or fewer.` },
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
      ...(rating !== undefined ? { rating } : {}),
      ...(coverImage ? { coverImage } : {}),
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
