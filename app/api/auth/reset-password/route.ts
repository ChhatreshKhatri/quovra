import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { hashToken } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`reset:${ip}`, 8, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const password = String(body?.password ?? "");

    if (!token) {
      return NextResponse.json({ message: "Reset token is missing." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { message: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    await connectDB();
    const tokenHash = hashToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        { message: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    user.passwordChangedAt = new Date();
    await user.save();

    return NextResponse.json({ message: "Password updated! You can now sign in." });
  } catch (error) {
    return toApiErrorResponse(error, "Unable to reset password right now.", "resetPassword error");
  }
}
