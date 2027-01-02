import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { User } from "@/lib/models/User";
import { toApiErrorResponse } from "@/lib/apiError";

export async function DELETE(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`delete-account:${userId}`, 3, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many requests. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const password = String(body?.password ?? "");
    if (!password) {
      return NextResponse.json(
        { message: "Please enter your password to confirm account deletion." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(userId).select("password").lean();
    if (!user) {
      return NextResponse.json({ message: "Account not found." }, { status: 404 });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return NextResponse.json(
        { message: "Incorrect password. Account was not deleted." },
        { status: 401 }
      );
    }

    await User.findByIdAndDelete(userId);

    const response = NextResponse.json({ message: "Your account has been deleted." });
    response.cookies.set("quovra_token", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Unable to delete your account right now.",
      "deleteAccount error"
    );
  }
}
