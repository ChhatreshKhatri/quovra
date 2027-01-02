import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit } from "@/lib/rateLimit";
import { createOneTimeToken, sendVerificationEmail } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`verify-resend:${userId}`, 3, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Please wait ${limit.retryAfterSec}s before requesting another link.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    await connectDB();
    const user = await User.findById(userId).select("name email emailVerified").lean();
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }
    if (user.emailVerified) {
      return NextResponse.json({ message: "Your email is already verified." });
    }

    const { raw, hash } = createOneTimeToken();
    await User.findByIdAndUpdate(userId, {
      $set: {
        emailVerifyTokenHash: hash,
        emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    await sendVerificationEmail(user.email, user.name, raw);
    return NextResponse.json({ message: "Verification link sent! Check your inbox." });
  } catch (error) {
    return toApiErrorResponse(error, "Unable to send verification email.", "resendVerify error");
  }
}
