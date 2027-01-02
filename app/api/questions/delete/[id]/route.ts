import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { Question } from "@/lib/models/Question";

export async function DELETE(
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
    await connectDB();
    const existing = await Question.findById(id).select({ userId: 1 });
    if (!existing) {
      return NextResponse.json({ message: "Question not found." }, { status: 404 });
    }
    if (!existing.userId || existing.userId !== userId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await Question.findByIdAndDelete(id);
    return NextResponse.json({ message: "Successfully deleted." });
  } catch (error) {
    console.error("deleteQuestion error:", error);
    return NextResponse.json({ message: "Failed to delete question." }, { status: 500 });
  }
}
