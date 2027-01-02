import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { signToken, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { hashToken } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`verify-email:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please wait ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    await connectDB();

    // OTP verification flow (email + 6-digit code)
    if (email && otp) {
      if (!/^\d{6}$/.test(otp)) {
        return NextResponse.json(
          { message: "Please enter a valid 6-digit verification code." },
          { status: 400 }
        );
      }

      const otpHash = hashToken(otp);
      const user = await User.findOne({
        email,
        emailVerifyTokenHash: otpHash,
        emailVerifyExpires: { $gt: new Date() },
      });

      if (!user) {
        return NextResponse.json(
          { message: "Invalid or expired verification code. Please try again or resend." },
          { status: 400 }
        );
      }

      user.emailVerified = true;
      user.emailVerifyTokenHash = null;
      user.emailVerifyExpires = null;
      await user.save();

      const jwtToken = signToken({ email: user.email, id: user._id.toString() });
      const response = NextResponse.json({
        message: "Email verified! Signing you in...",
        result: toPublicUser(user, true),
        token: jwtToken,
      });
      response.cookies.set("quovra_token", jwtToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }

    // Legacy link token verification flow
    if (!token) {
      return NextResponse.json({ message: "Verification code is missing." }, { status: 400 });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      emailVerifyTokenHash: tokenHash,
      emailVerifyExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        { message: "This verification link is invalid or has expired." },
        { status: 400 }
      );
    }

    user.emailVerified = true;
    user.emailVerifyTokenHash = null;
    user.emailVerifyExpires = null;
    await user.save();

    return NextResponse.json({ message: "Your email is verified! Welcome to Quovra." });
  } catch (error) {
    return toApiErrorResponse(error, "Unable to verify email right now.", "verifyEmail error");
  }
}
