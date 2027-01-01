import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/Question";

export async function GET() {
  try {
    await connectDB();
    const questionList = await Question.find().sort({ askedOn: -1 }).lean();
    return NextResponse.json(questionList);
  } catch (error) {
    console.error("getAllQuestions error:", error);
    return NextResponse.json({ message: "Failed to load questions." }, { status: 500 });
  }
}
