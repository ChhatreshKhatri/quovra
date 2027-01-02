import type { Metadata } from "next";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return {
      title: "Member Not Found",
      robots: { index: false, follow: false },
    };
  }

  try {
    await connectDB();
    const user = await User.findById(id).select("name about").lean();
    if (!user) {
      return {
        title: "Member Not Found",
        robots: { index: false, follow: false },
      };
    }

    const description =
      user.about?.trim() ||
      `View posts, replies, and topics shared by ${user.name} on Quovra.`;
    const canonical = `/users/${id}`;

    return {
      title: user.name,
      description: description.slice(0, 160),
      alternates: { canonical },
      openGraph: {
        title: `${user.name} · Quovra`,
        description: description.slice(0, 160),
        url: canonical,
        type: "profile",
      },
    };
  } catch {
    return {
      title: "Member Profile",
      alternates: { canonical: `/users/${id}` },
    };
  }
}

export default function UserProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
