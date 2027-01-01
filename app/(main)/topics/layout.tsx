import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore Topics",
  description:
    "Discover questions, articles, guides, reviews, discussions, and creative writing organized by topic on Quovra.",
  alternates: { canonical: "/topics" },
};

export default function TopicsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
