import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { signToken, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`login:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { message: `Too many sign-in attempts. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json({ message: "Email and password are required." }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
    }

    await connectDB();
    const existingUser = await User.findOne({ email });
    // Generic error message to avoid account enumeration
    if (!existingUser) {
      return NextResponse.json({ message: "Invalid email or password." }, { status: 401 });
    }

    const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
    if (!isPasswordCorrect) {
      return NextResponse.json({ message: "Invalid email or password." }, { status: 401 });
    }

    if (existingUser.emailVerified === false) {
      return NextResponse.json(
        {
          requiresVerification: true,
          email: existingUser.email,
          message: "Please verify your email with the 6-digit code before signing in.",
        },
        { status: 403 }
      );
    }

    const token = signToken({ email: existingUser.email, id: existingUser._id.toString() });
    const response = NextResponse.json({ result: toPublicUser(existingUser, true), token });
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
      "Unable to sign in right now. Please try again.",
      "Login error"
    );
  }
}
