import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search across questions, articles, guides, reviews, discussions, creative writing, and topics on Quovra.",
  alternates: { canonical: "/search" },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
