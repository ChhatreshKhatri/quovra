import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { signToken, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { toApiErrorResponse } from "@/lib/apiError";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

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
    const rawIdentifier = String(body?.identifier ?? body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { message: "Email or username and password are required." },
        { status: 400 }
      );
    }

    const isEmail = rawIdentifier.includes("@") && !rawIdentifier.startsWith("@");
    const normalizedUsername = rawIdentifier.startsWith("@")
      ? rawIdentifier.slice(1)
      : rawIdentifier;

    if (isEmail && !EMAIL_RE.test(rawIdentifier)) {
      return NextResponse.json(
        { message: "Please enter a valid email address or username." },
        { status: 400 }
      );
    }
    if (!isEmail && !USERNAME_RE.test(normalizedUsername)) {
      return NextResponse.json(
        { message: "Please enter a valid email address or username." },
        { status: 400 }
      );
    }

    await connectDB();
    const existingUser = await User.findOne(
      isEmail ? { email: rawIdentifier } : { username: normalizedUsername }
    );
    // Generic error message to avoid account enumeration
    if (!existingUser) {
      return NextResponse.json(
        { message: "Invalid email, username, or password." },
        { status: 401 }
      );
    }

    const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
    if (!isPasswordCorrect) {
      return NextResponse.json(
        { message: "Invalid email, username, or password." },
        { status: 401 }
      );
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
