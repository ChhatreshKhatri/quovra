import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUserId, signToken, toPublicUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { moderateContent } from "@/lib/moderation";
import { LIMITS } from "@/lib/constants";
import { createOtpCode, hashToken, sendEmailChangeOtpEmail } from "@/lib/email";
import { User } from "@/lib/models/User";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`change-email-req:${userId}`, 3, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Please wait ${limit.retryAfterSec}s before requesting new codes.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const newEmail = String(body?.newEmail ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(newEmail)) {
      return NextResponse.json(
        { message: "Please enter a valid new email address." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(userId).select("name email emailChangedAt").lean();
    if (!user) {
      return NextResponse.json({ message: "Account not found." }, { status: 404 });
    }
    if (user.emailChangedAt) {
      const cooldownMs = LIMITS.emailChangeCooldownDays * 24 * 60 * 60 * 1000;
      const elapsed = Date.now() - new Date(user.emailChangedAt).getTime();
      if (elapsed < cooldownMs) {
        const daysLeft = Math.max(1, Math.ceil((cooldownMs - elapsed) / (24 * 60 * 60 * 1000)));
        return NextResponse.json(
          {
            message: `You can change your email once every ${LIMITS.emailChangeCooldownDays} days. Try again in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}.`,
          },
          { status: 429 }
        );
      }
    }
    if (user.email === newEmail) {
      return NextResponse.json(
        { message: "That is already your current email address." },
        { status: 400 }
      );
    }
    if (await User.exists({ email: newEmail, _id: { $ne: userId } })) {
      return NextResponse.json(
        { message: "That email address is already linked to another account." },
        { status: 409 }
      );
    }

    const emailLocal = newEmail.split("@")[0] ?? newEmail;
    const mod = await moderateContent({ email: emailLocal });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    const oldCode = createOtpCode();
    const newCode = createOtpCode();
    await User.findByIdAndUpdate(userId, {
      $set: {
        pendingEmail: newEmail,
        pendingEmailOldOtpHash: oldCode.hash,
        pendingEmailNewOtpHash: newCode.hash,
        pendingEmailExpires: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const [oldRes, newRes] = await Promise.all([
      sendEmailChangeOtpEmail(user.email, user.name, oldCode.otp, "old", newEmail),
      sendEmailChangeOtpEmail(newEmail, user.name, newCode.otp, "new", newEmail),
    ]);
    if ((!oldRes.sent && !oldRes.skipped) || (!newRes.sent && !newRes.skipped)) {
      const quotaExceeded = Boolean(oldRes.quotaExceeded || newRes.quotaExceeded);
      return NextResponse.json(
        {
          message: quotaExceeded
            ? "Our email sending limit has been reached temporarily, so email updates aren't available right now. Please try again later."
            : "Could not deliver verification codes right now. Please try again later.",
        },
        { status: quotaExceeded ? 429 : 502 }
      );
    }

    return NextResponse.json({
      pendingEmail: newEmail,
      message: "Verification codes sent to both your current and new email.",
    });
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Unable to send email change codes right now.",
      "changeEmailRequest error"
    );
  }
}

export async function PATCH(request: Request) {
  const userId = getAuthUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`change-email-verify:${userId}`, 6, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: `Too many attempts. Please wait ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const oldOtp = String(body?.oldOtp ?? "").trim();
    const newOtp = String(body?.newOtp ?? "").trim();

    if (!/^\d{6}$/.test(oldOtp) || !/^\d{6}$/.test(newOtp)) {
      return NextResponse.json(
        { message: "Please enter both 6-digit verification codes." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(userId);
    if (
      !user ||
      !user.pendingEmail ||
      !user.pendingEmailOldOtpHash ||
      !user.pendingEmailNewOtpHash ||
      !user.pendingEmailExpires ||
      user.pendingEmailExpires.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { message: "Email change request expired or not found. Please request new codes." },
        { status: 400 }
      );
    }

    if (
      hashToken(oldOtp) !== user.pendingEmailOldOtpHash ||
      hashToken(newOtp) !== user.pendingEmailNewOtpHash
    ) {
      return NextResponse.json(
        { message: "One or both verification codes are incorrect." },
        { status: 400 }
      );
    }

    if (await User.exists({ email: user.pendingEmail, _id: { $ne: userId } })) {
      return NextResponse.json(
        { message: "That email address is already linked to another account." },
        { status: 409 }
      );
    }

    user.email = user.pendingEmail;
    user.emailVerified = true;
    user.emailChangedAt = new Date();
    user.pendingEmail = null;
    user.pendingEmailOldOtpHash = null;
    user.pendingEmailNewOtpHash = null;
    user.pendingEmailExpires = null;
    user.passwordChangedAt = new Date();
    await user.save();

    const token = signToken({ email: user.email, id: user._id.toString() });
    const response = NextResponse.json({
      message: "Email updated successfully.",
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
      "Unable to verify email change right now.",
      "changeEmailVerify error"
    );
  }
}
