import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createOneTimeToken, sendPasswordResetEmail } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_OK =
  "If an account exists for that email, we sent a one-time password reset link (expires in 1 hour).";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`forgot:${ip}`, 5, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email }).select("name email").lean();
    if (user) {
      const { raw, hash } = createOneTimeToken();
      await User.findByIdAndUpdate(user._id, {
        $set: {
          resetPasswordTokenHash: hash,
          resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        },
      });
      const emailResult = await sendPasswordResetEmail(user.email, user.name, raw);
      if (!emailResult.sent && !emailResult.skipped) {
        return NextResponse.json(
          {
            message: emailResult.quotaExceeded
              ? "Our email sending limit has been reached temporarily, so reset links can't be sent right now. Please try again later."
              : "Could not deliver the password reset email right now. Please try again later.",
          },
          { status: emailResult.quotaExceeded ? 429 : 502 }
        );
      }
    }

    // Always return generic success to prevent email enumeration
    return NextResponse.json({ message: GENERIC_OK });
  } catch (error) {
    return toApiErrorResponse(error, "Unable to process reset request.", "forgotPassword error");
  }
}
