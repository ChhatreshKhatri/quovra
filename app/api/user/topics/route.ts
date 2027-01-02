import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { LIMITS } from "@/lib/constants";
import { toApiErrorResponse } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawSlug = typeof body?.slug === "string" ? body.slug : "";
    const slug = rawSlug
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/\s+/g, "-")
      .slice(0, LIMITS.maxTopicChars);

    if (!slug) {
      return NextResponse.json({ message: "Topic slug is required." }, { status: 400 });
    }

    await connectDB();
    const user = await User.findById(userId).select("tags").lean();
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const current = Array.isArray(user.tags) ? user.tags : [];
    const exists = current.includes(slug);

    if (!exists && current.length >= LIMITS.maxProfileTopics) {
      return NextResponse.json(
        { message: `You can follow up to ${LIMITS.maxProfileTopics} topics.` },
        { status: 400 }
      );
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      exists ? { $pull: { tags: slug } } : { $addToSet: { tags: slug } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      following: !exists,
      tags: updated.tags ?? [],
      user: toPublicUser(updated, true),
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to update followed topic.", "toggleTopic error");
  }
}
