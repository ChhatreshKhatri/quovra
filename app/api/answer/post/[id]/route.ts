import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { Question } from "@/lib/models/Question";
import { moderateContent } from "@/lib/moderation";
import { LIMITS } from "@/lib/constants";
import { toApiErrorResponse } from "@/lib/apiError";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`reply:${userId}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many replies submitted. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Question not found." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const answerBody = String(body?.answerBody ?? "").trim();
    const userAnswered = String(body?.userAnswered ?? "").trim();

    if (!answerBody || !userAnswered) {
      return NextResponse.json(
        { message: "Answer body and author are required." },
        { status: 400 }
      );
    }

    if (answerBody.length > LIMITS.maxReplyChars) {
      return NextResponse.json(
        { message: `Reply must be ${LIMITS.maxReplyChars.toLocaleString()} characters or fewer.` },
        { status: 400 }
      );
    }

    const mod = await moderateContent({
      reply: answerBody,
      "display name": userAnswered,
    });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    await connectDB();
    const question = await Question.findById(id);
    if (!question) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }

    question.answer.push({
      answerBody,
      userAnswered,
      userId,
      answeredOn: new Date(),
    });
    question.noOfAnswers = question.answer.length;
    await question.save();

    return NextResponse.json(question);
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Failed to post your reply. Please try again.",
      "postAnswer error"
    );
  }
}
