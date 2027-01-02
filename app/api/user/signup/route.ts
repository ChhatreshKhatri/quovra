import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { signToken, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { moderateContent } from "@/lib/moderation";
import { createOneTimeToken, sendVerificationEmail } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { message: "Display name must be between 2 and 60 characters." },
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

    const emailLocal = email.split("@")[0] ?? email;
    const mod = await moderateContent({ "display name": name, email: emailLocal });
    if (!mod.allowed) {
      return NextResponse.json({ message: mod.reason }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const { raw: verifyRaw, hash: verifyHash } = createOneTimeToken();
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      emailVerified: false,
      emailVerifyTokenHash: verifyHash,
      emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    // Best-effort verification email — never blocks account creation if provider isn't configured yet
    void sendVerificationEmail(newUser.email, newUser.name, verifyRaw);
    const token = signToken({ email: newUser.email, id: newUser._id.toString() });
    const response = NextResponse.json(
      { result: toPublicUser(newUser, true), token },
      { status: 201 }
    );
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
      "Unable to create your account right now. Please try again.",
      "Signup error"
    );
  }
}
