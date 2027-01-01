import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { toPublicUser } from "@/lib/auth";
import { User } from "@/lib/models/User";

export async function GET() {
  try {
    await connectDB();
    const allUsers = await User.find().select({ password: 0, email: 0 }).lean();
    return NextResponse.json(allUsers.map((u) => toPublicUser(u, false)));
  } catch (error) {
    console.error("getAllUsers error:", error);
    return NextResponse.json({ message: "Failed to load users." }, { status: 500 });
  }
}
