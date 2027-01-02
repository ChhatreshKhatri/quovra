"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Compass,
  Feather,
  FileText,
  HelpCircle,
  Home,
  Info,
  Layers,
  MessageCircle,
  Star,
} from "lucide-react";
import { LABELS, ROUTES } from "@/lib/constants";
import { useAuth } from "./AuthProvider";

const PRIMARY_NAV = [
  { href: ROUTES.home, label: "Home", Icon: Home },
  { href: ROUTES.explore, label: "Explore", Icon: Compass },
  { href: ROUTES.topics, label: "Topics", Icon: Layers },
  { href: ROUTES.saved, label: LABELS.saved, Icon: Bookmark },
] as const;

const BROWSE_NAV = [
  { href: ROUTES.questions, label: "Questions", Icon: HelpCircle },
  { href: ROUTES.discussions, label: "Discussions", Icon: MessageCircle },
  { href: ROUTES.articles, label: "Articles", Icon: FileText },
  { href: ROUTES.guides, label: "Guides", Icon: BookOpen },
  { href: ROUTES.reviews, label: "Reviews", Icon: Star },
  { href: ROUTES.creative, label: "Creative", Icon: Feather },
] as const;

function SidebarLink({
  href,
  label,
  Icon,
  active,
}: {
  href: string;
  label: string;
  Icon: typeof Home;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm transition-all duration-150 ${
        active
          ? "bg-indigo-50/90 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70"
          : "text-slate-600 hover:bg-white hover:text-indigo-700 hover:shadow-xs"
      }`}
    >
      <Icon
        className={`h-4 w-4 shrink-0 ${active ? "text-indigo-600" : "text-slate-500"}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { session, ready } = useAuth();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const primaryItems = PRIMARY_NAV.filter(
    (item) => item.href !== ROUTES.saved || Boolean(ready && session)
  );

  return (
    <aside className="hidden md:block w-44 shrink-0 self-start sticky top-24">
      <nav className="max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto no-scrollbar pb-4">
        <div className="space-y-1">
          {primaryItems.map((item) => (
            <SidebarLink key={item.href} {...item} active={isActive(item.href)} />
          ))}
        </div>

        <div className="space-y-1 border-t border-slate-200/70 pt-3">
          <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Browse
          </p>
          {BROWSE_NAV.map((item) => (
            <SidebarLink key={item.href} {...item} active={isActive(item.href)} />
          ))}
        </div>

        <div className="border-t border-slate-200/70 pt-3">
          <SidebarLink
            href="/how-it-works"
            label="How It Works"
            Icon={Info}
            active={isActive("/how-it-works")}
          />
        </div>
      </nav>
    </aside>
  );
}
