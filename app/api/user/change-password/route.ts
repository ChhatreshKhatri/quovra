import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { getAuthUserId, signToken, toPublicUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { User } from "@/lib/models/User";
import { toApiErrorResponse } from "@/lib/apiError";

export async function PATCH(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`change-password:${userId}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many password attempts. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const currentPassword = String(body?.currentPassword ?? "");
    const newPassword = String(body?.newPassword ?? "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: "Current and new password are required." },
        { status: 400 }
      );
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { message: "New password must be at least 8 characters long." },
        { status: 400 }
      );
    }
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { message: "New password must be different from your current password." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ message: "Account not found." }, { status: 404 });
    }

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) {
      return NextResponse.json(
        { message: "Current password is incorrect." },
        { status: 401 }
      );
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    await user.save();

    // Issue a fresh JWT so this device stays signed in while old sessions are invalidated
    const token = signToken({ email: user.email, id: user._id.toString() });
    const response = NextResponse.json({
      message: "Password updated successfully.",
      result: toPublicUser(user, true),
      token,
    });
    response.cookies.set("quovra_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Unable to update password right now.",
      "changePassword error"
    );
  }
}
