import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { moderateContent } from "@/lib/moderation";
import { createOtpCode, sendVerificationOtpEmail } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

async function generateUniqueUsername(displayName: string): Promise<string> {
  const base = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 18);
  const root = base.length >= 3 ? base : `member_${base || "user"}`.slice(0, 18);

  if (!(await User.exists({ username: root }))) {
    return root;
  }

  for (let i = 0; i < 10; i++) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const candidate = `${root.slice(0, 20)}_${suffix}`;
    if (!(await User.exists({ username: candidate }))) {
      return candidate;
    }
  }
  return `user_${Date.now().toString(36).slice(-8)}`;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`signup:${ip}`, 8, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const rawUsername =
      typeof body?.username === "string"
        ? body.username.trim().toLowerCase().replace(/^@+/, "")
        : "";

    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { message: "Display name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }
    if (rawUsername && !USERNAME_RE.test(rawUsername)) {
      return NextResponse.json(
        { message: "Username must be 3–24 characters using lowercase letters, numbers, or underscores." },
        { status: 400 }
      );
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { message: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { message: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    await connectDB();
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { message: "An account with this email already exists. Try signing in instead." },
        { status: 409 }
      );
    }

    const username = rawUsername || (await generateUniqueUsername(name));
    if (rawUsername && (await User.exists({ username: rawUsername }))) {
      return NextResponse.json(
        { message: `Username @${rawUsername} is already taken.` },
        { status: 409 }
      );
    }

    const emailLocal = email.split("@")[0] ?? email;
    const mod = await moderateContent({
      "display name": name,
      username,
      email: emailLocal,
    });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const { otp, hash: otpHash } = createOtpCode();
    await User.create({
      name,
      username,
      email,
      password: hashedPassword,
      emailVerified: false,
      emailVerifyTokenHash: otpHash,
      emailVerifyExpires: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
    });

    const emailResult = await sendVerificationOtpEmail(email, name, otp);
    if (!emailResult.sent && !emailResult.skipped) {
      return NextResponse.json(
        {
          email,
          username,
          message: emailResult.quotaExceeded
            ? "Our email sending limit has been reached temporarily, so we couldn't send your verification code right now. Your account is reserved — please try again later."
            : "Your account was created, but we couldn't deliver the verification code right now. Please try signing in later to resend it.",
        },
        { status: emailResult.quotaExceeded ? 429 : 502 }
      );
    }

    return NextResponse.json(
      {
        requiresVerification: true,
        email,
        username,
        message: "We sent a 6-digit verification code to your email.",
      },
      { status: 201 }
    );
  } catch (error) {
    return toApiErrorResponse(
      error,
      "Unable to create your account right now. Please try again.",
      "Signup error"
    );
  }
}
