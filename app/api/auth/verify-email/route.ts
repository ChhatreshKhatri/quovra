import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { hashToken } from "@/lib/email";
import { toApiErrorResponse } from "@/lib/apiError";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token) {
      return NextResponse.json({ message: "Verification token is missing." }, { status: 400 });
    }

    await connectDB();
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
