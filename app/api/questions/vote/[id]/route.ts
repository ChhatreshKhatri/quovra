import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { Question } from "@/lib/models/Question";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Question not found." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const value = String(body?.value ?? "");
    if (value !== "upVote" && value !== "downVote") {
      return NextResponse.json({ message: "Invalid vote value." }, { status: 400 });
    }

    await connectDB();
    const question = await Question.findById(id);
    if (!question) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }

    const uid = String(userId);
    const hasUp = question.upVote.includes(uid);
    const hasDown = question.downVote.includes(uid);

    if (value === "upVote") {
      question.downVote = question.downVote.filter((v) => v !== uid);
      question.upVote = hasUp
        ? question.upVote.filter((v) => v !== uid)
        : [...question.upVote, uid];
    } else {
      question.upVote = question.upVote.filter((v) => v !== uid);
      question.downVote = hasDown
        ? question.downVote.filter((v) => v !== uid)
        : [...question.downVote, uid];
    }

    await question.save();
    return NextResponse.json({
      upVote: question.upVote,
      downVote: question.downVote,
      message: "Voted successfully.",
    });
  } catch (error) {
    console.error("voteQuestion error:", error);
    return NextResponse.json({ message: "Failed to vote." }, { status: 500 });
  }
}
