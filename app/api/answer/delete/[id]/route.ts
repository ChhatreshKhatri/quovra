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
    const answerId = String(body?.answerId ?? "");
    if (!mongoose.Types.ObjectId.isValid(answerId)) {
      return NextResponse.json({ message: "Answer not found." }, { status: 404 });
    }

    await connectDB();
    const question = await Question.findById(id);
    if (!question) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }

    const target = question.answer.find((a) => a._id?.toString() === answerId);
    if (!target) {
      return NextResponse.json({ message: "Answer not found." }, { status: 404 });
    }
    if (!target.userId || target.userId !== userId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    question.answer = question.answer.filter((a) => a._id?.toString() !== answerId);
    question.noOfAnswers = question.answer.length;
    await question.save();

    return NextResponse.json(question);
  } catch (error) {
    console.error("deleteAnswer error:", error);
    return NextResponse.json({ message: "Failed to delete answer." }, { status: 500 });
  }
}
