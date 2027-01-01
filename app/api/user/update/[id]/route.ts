import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUserId, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { moderateContent } from "@/lib/moderation";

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
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }
  if (userId !== id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const about = String(body?.about ?? "").trim();
    const tags: string[] = Array.isArray(body?.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 });
    }

    const mod = await moderateContent({
      "display name": name,
      bio: about,
      topics: tags.join(", "),
    });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { name, about, tags } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    return NextResponse.json(toPublicUser(updated, true));
  } catch (error) {
    console.error("updateProfile error:", error);
    return NextResponse.json({ message: "Failed to update profile." }, { status: 500 });
  }
}
