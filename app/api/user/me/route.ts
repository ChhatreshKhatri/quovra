import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthTokenPayload, toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";

export const dynamic = "force-dynamic";

function unauthorizedWithClearCookie(message: string) {
  const res = NextResponse.json({ message }, { status: 401 });
  res.cookies.set("quovra_token", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function GET(request: Request) {
  const payload = getAuthTokenPayload(request);
  if (!payload) {
    return unauthorizedWithClearCookie("Unauthorized");
  }

  try {
    await connectDB();
    const user = await User.findById(payload.id)
      .select("name username email about tags emailVerified passwordChangedAt joinedOn")
      .lean();

    if (!user) {
      return unauthorizedWithClearCookie("Account not found.");
    }

    // Invalidate sessions issued before the user's most recent password reset
    if (user.passwordChangedAt && payload.iat) {
      const changedSec = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
      if (payload.iat < changedSec) {
        return unauthorizedWithClearCookie("Session expired after password change.");
      }
    }

    return NextResponse.json({ user: toPublicUser(user, true) });
  } catch {
    return NextResponse.json({ message: "Failed to verify session." }, { status: 500 });
  }
}
