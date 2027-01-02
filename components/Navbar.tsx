"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Feather,
  FileText,
  HelpCircle,
  Home,
  Info,
  Layers,
  MessageCircle,
  MessageSquare,
  Plus,
  Star,
  User,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { BrandLogo } from "./BrandLogo";
import { CommandSearch } from "./CommandSearch";
import { LABELS, ROUTES } from "@/lib/constants";

const MOBILE_NAV = [
  { href: "/", label: "Home", Icon: Home, isAsk: false },
  { href: "/questions", label: "Questions", Icon: MessageSquare, isAsk: false },
  { href: "/ask", label: "Create", Icon: Plus, isAsk: true },
  { href: "/topics", label: "Topics", Icon: Layers, isAsk: false },
  { href: "/how-it-works", label: "Guide", Icon: Info, isAsk: false },
] as const;

const CREATE_OPTIONS = [
  { href: "/ask?type=question", label: "Ask a question", desc: "Get answers from community & AI", Icon: HelpCircle },
  { href: "/ask?type=blog", label: "Write an article", desc: "Share ideas, blogs, or stories", Icon: FileText },
  { href: "/ask?type=guide", label: "Publish a guide", desc: "Step-by-step tutorials & tips", Icon: BookOpen },
  { href: "/ask?type=discussion", label: "Start a discussion", desc: "Spark an open conversation", Icon: MessageCircle },
  { href: "/ask?type=review", label: "Write a review", desc: "Share pros, cons & experiences", Icon: Star },
  { href: "/ask?type=poem", label: "Share creative writing", desc: "Poems, essays & reflections", Icon: Feather },
] as const;

function CreateMenuItems({ onSelect }: { onSelect: () => void }) {
  return (
    <>
      {CREATE_OPTIONS.map(({ href, label, desc, Icon }) => (
        <Link
          key={href}
          href={href}
          role="menuitem"
          onClick={onSelect}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 active:bg-indigo-50 hover:bg-indigo-50/70 transition group"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-white">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
              {label}
            </span>
            <span className="block truncate text-[11px] text-slate-500">{desc}</span>
          </span>
        </Link>
      ))}
    </>
  );
}

export function Navbar() {
  const { session, ready, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [mobileCreateOpen, setMobileCreateOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const createRef = useRef<HTMLDivElement>(null);
  const mobileCreateRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (createRef.current && !createRef.current.contains(e.target as Node)) {
        setCreateOpen(false);
      }
      if (mobileCreateRef.current && !mobileCreateRef.current.contains(e.target as Node)) {
        setMobileCreateOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCreateOpen(false);
        setMobileCreateOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (pathname.startsWith("/auth")) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <BrandLogo size={32} className="rounded-xl transition group-hover:scale-105" />
            <span className="hidden sm:inline text-[17px] font-bold tracking-tight text-slate-900">
              Quo<span className="text-qovra">vra</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex min-w-0 flex-1 max-w-md items-center justify-between gap-2 rounded-full border border-slate-200/90 bg-slate-100/70 px-3 sm:px-4 py-1.5 text-sm text-slate-400 hover:border-indigo-300 hover:bg-white transition cursor-pointer"
          >
            <span className="truncate sm:hidden">Search...</span>
            <span className="hidden sm:inline truncate">
              Search questions, articles, or #topics...
            </span>
            <kbd className="pointer-events-none hidden sm:inline-flex shrink-0 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div ref={createRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={createOpen}
                aria-haspopup="menu"
                onClick={() => setCreateOpen((v) => !v)}
                className="inline-flex min-w-[92px] items-center justify-center gap-1 rounded-full bg-qovra px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:shadow-[0_4px_14px_-2px_rgba(79,70,229,0.5)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
              >
                <Plus
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    createOpen ? "rotate-45" : ""
                  }`}
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
                <span>{createOpen ? "Close" : "Create"}</span>
              </button>

              {createOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
                >
                  <CreateMenuItems onSelect={() => setCreateOpen(false)} />
                </div>
              )}
            </div>

            {!ready ? (
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 rounded-full bg-slate-200/80 animate-pulse"
              />
            ) : session ? (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  aria-label="Open profile menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full p-0.5 hover:bg-slate-100 transition cursor-pointer"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-qovra text-xs font-bold text-white shadow-sm">
                    {session.result.name.charAt(0).toUpperCase()}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {session.result.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {session.result.email}
                      </p>
                    </div>
                    <Link
                      href={`/users/${session.result._id}`}
                      onClick={() => setMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      Profile &amp; Settings
                    </Link>
                    <Link
                      href={ROUTES.saved}
                      onClick={() => setMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {LABELS.saved}
                    </Link>
                    <Link
                      href="/ask"
                      onClick={() => setMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      Create post
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                        router.push("/");
                      }}
                      className="block w-full px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                aria-label="Sign in"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2 sm:px-3.5 sm:py-1.5 text-xs font-semibold text-slate-800 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-[0.98] transition"
              >
                <User className="h-4 w-4 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Backdrop when mobile Create menu is open */}
      {mobileCreateOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileCreateOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Modern floating bottom navigation bar (mobile only, fits down to 320px) */}
      <nav
        ref={mobileCreateRef}
        aria-label="Mobile navigation"
        className="fixed bottom-2.5 left-1/2 z-50 w-[calc(100%-1rem)] max-w-md -translate-x-1/2 md:hidden rounded-2xl border border-slate-200/80 bg-white/95 px-1.5 py-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] backdrop-blur-xl"
        style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {mobileCreateOpen && (
          <div
            role="menu"
            aria-label="Create content"
            className="absolute bottom-full left-0 right-0 mb-2.5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl"
          >
            <p className="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Create something new
            </p>
            <div className="grid grid-cols-1 gap-0.5">
              <CreateMenuItems onSelect={() => setMobileCreateOpen(false)} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-5 items-center gap-0.5 sm:gap-1">
          {MOBILE_NAV.map(({ href, label, Icon, isAsk }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

            if (isAsk) {
              return (
                <button
                  key={href}
                  type="button"
                  aria-expanded={mobileCreateOpen}
                  aria-haspopup="menu"
                  onClick={() => setMobileCreateOpen((v) => !v)}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-qovra px-0.5 py-1.5 text-white shadow-sm active:scale-[0.96] transition cursor-pointer"
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      mobileCreateOpen ? "rotate-45" : ""
                    }`}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate text-[9.5px] sm:text-[10px] font-semibold leading-none">
                    {mobileCreateOpen ? "Close" : label}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileCreateOpen(false)}
                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                <span
                  className={`max-w-full truncate text-[9.5px] sm:text-[10px] leading-none ${
                    active ? "font-semibold" : "font-medium"
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
