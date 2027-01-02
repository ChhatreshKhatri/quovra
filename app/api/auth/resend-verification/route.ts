import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createOtpCode, sendVerificationOtpEmail } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const authUserId = getAuthUserId(request);
    const ip = getClientIp(request);

    const limitKey = authUserId ? `verify-resend:${authUserId}` : `verify-resend:${ip}:${rawEmail}`;
    const limit = checkRateLimit(limitKey, 3, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Please wait ${limit.retryAfterSec}s before requesting another code.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    await connectDB();
    const user = authUserId
      ? await User.findById(authUserId).select("name email emailVerified").lean()
      : EMAIL_RE.test(rawEmail)
        ? await User.findOne({ email: rawEmail }).select("name email emailVerified").lean()
        : null;

    if (user && !user.emailVerified) {
      const { otp, hash } = createOtpCode();
      await User.findByIdAndUpdate(user._id, {
        $set: {
          emailVerifyTokenHash: hash,
          emailVerifyExpires: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
      const emailResult = await sendVerificationOtpEmail(user.email, user.name, otp);
      if (!emailResult.sent && !emailResult.skipped) {
        return NextResponse.json(
          {
            message: emailResult.quotaExceeded
              ? "Our email sending limit has been reached temporarily, so verification codes can't be sent right now. Please try again later."
              : "Could not deliver the verification email right now. Please try again later or contact support.",
          },
          { status: emailResult.quotaExceeded ? 429 : 502 }
        );
      }
    }

    return NextResponse.json({
      message: "If an unverified account exists for that email, we sent a new 6-digit code.",
    });
  } catch (error) {
    return toApiErrorResponse(error, "Unable to send verification code.", "resendVerify error");
  }
}
