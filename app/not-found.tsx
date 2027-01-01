import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, Layers, Search } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="w-full rounded-3xl border border-slate-200/80 bg-white px-6 py-12 sm:px-10 shadow-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size={44} className="rounded-2xl shadow-sm" />
          <p className="text-6xl sm:text-7xl font-extrabold tracking-tight text-qovra leading-none">
            404
          </p>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            This page couldn&apos;t be found
          </h1>
          <p className="mx-auto max-w-md text-sm text-slate-500 leading-relaxed">
            The link may be broken, moved, or removed. Try heading back home or exploring Quovra&apos;s community posts and topics.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 rounded-full bg-qovra px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 transition"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link
            href={ROUTES.explore}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700 transition"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Link>
          <Link
            href={ROUTES.topics}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700 transition"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Topics</span>
          </Link>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <Link
            href={ROUTES.howItWorks}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New here? See how Quovra works →</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
