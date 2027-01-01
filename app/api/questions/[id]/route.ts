import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Question not found." }, { status: 404 });
  }

  try {
    await connectDB();
    const question = await Question.findById(id).lean();
    if (!question) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }
    return NextResponse.json(question);
  } catch (error) {
    console.error("getQuestion error:", error);
    return NextResponse.json({ message: "Failed to load question." }, { status: 500 });
  }
}
