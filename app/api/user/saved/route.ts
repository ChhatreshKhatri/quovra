import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { Question } from "@/lib/models/Question";
import { LIMITS } from "@/lib/constants";
import { toApiErrorResponse } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const user = await User.findById(userId).select("savedPosts").lean();
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const savedIds = Array.isArray(user.savedPosts) ? user.savedPosts : [];
    const { searchParams } = new URL(request.url);
    if (searchParams.get("full") !== "1") {
      return NextResponse.json({ savedIds });
    }

    const validIds = savedIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (validIds.length === 0) {
      return NextResponse.json({ savedIds: [], posts: [] });
    }

    const docs = await Question.find({ _id: { $in: validIds } }).lean();
    const docMap = new Map(docs.map((d) => [d._id.toString(), d]));
    // Preserve most-recently-saved order (newest first)
    const posts = [...savedIds]
      .reverse()
      .map((id) => docMap.get(id))
      .filter(Boolean);

    return NextResponse.json({ savedIds, posts });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load saved posts.", "getSaved error");
  }
}

export async function PATCH(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const postId = typeof body?.postId === "string" ? body.postId.trim() : "";
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return NextResponse.json({ message: "Invalid post ID." }, { status: 400 });
    }

    await connectDB();
    const user = await User.findById(userId).select("savedPosts").lean();
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const current = Array.isArray(user.savedPosts) ? user.savedPosts : [];
    const exists = current.includes(postId);

    if (!exists && current.length >= LIMITS.maxSavedPosts) {
      return NextResponse.json(
        { message: `You can save up to ${LIMITS.maxSavedPosts} posts.` },
        { status: 400 }
      );
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      exists
        ? { $pull: { savedPosts: postId } }
        : { $addToSet: { savedPosts: postId } },
      { new: true, select: "savedPosts" }
    ).lean();

    const savedIds = Array.isArray(updated?.savedPosts) ? updated.savedPosts : [];
    return NextResponse.json({ saved: !exists, savedIds });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to update saved post.", "toggleSaved error");
  }
}

export async function DELETE(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    await User.findByIdAndUpdate(userId, { $set: { savedPosts: [] } });
    return NextResponse.json({ savedIds: [] });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to clear saved posts.", "clearSaved error");
  }
}
