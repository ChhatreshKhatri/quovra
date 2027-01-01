import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Post",
  robots: { index: false, follow: false },
};

export default function AskLayout({ children }: { children: React.ReactNode }) {
  return children;
}
