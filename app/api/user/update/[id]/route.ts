import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUserId, toPublicUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { LIMITS } from "@/lib/constants";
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

  const limit = checkRateLimit(`update-profile:${userId}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many profile updates. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const rawUsername = typeof body?.username === "string" ? body.username.trim().toLowerCase().replace(/^@+/, "") : "";
    const about = String(body?.about ?? "").trim();
    const tags: string[] = Array.isArray(body?.tags)
      ? body.tags
          .map((t: unknown) => String(t).trim().slice(0, LIMITS.maxTopicChars))
          .filter(Boolean)
          .slice(0, LIMITS.maxProfileTopics)
      : [];

    if (!name || name.length > 60) {
      return NextResponse.json(
        { message: "Name must be between 1 and 60 characters." },
        { status: 400 }
      );
    }
    if (rawUsername && !/^[a-z0-9_]{3,24}$/.test(rawUsername)) {
      return NextResponse.json(
        { message: "Username must be 3–24 characters using lowercase letters, numbers, or underscores." },
        { status: 400 }
      );
    }
    if (about.length > 500) {
      return NextResponse.json(
        { message: "Bio must be 500 characters or fewer." },
        { status: 400 }
      );
    }

    const mod = await moderateContent({
      "display name": name,
      ...(rawUsername ? { username: rawUsername } : {}),
      bio: about,
      topics: tags.join(", "),
    });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    await connectDB();
    const existing = await User.findById(id).select("username").lean();
    if (!existing) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }
    // Username handles are permanent once assigned
    const shouldSetUsername = Boolean(rawUsername && !existing.username);
    if (shouldSetUsername) {
      const taken = await User.findOne({ username: rawUsername, _id: { $ne: id } }).select("_id").lean();
      if (taken) {
        return NextResponse.json(
          { message: `Username @${rawUsername} is already taken.` },
          { status: 409 }
        );
      }
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { name, about, tags, ...(shouldSetUsername ? { username: rawUsername } : {}) } },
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
