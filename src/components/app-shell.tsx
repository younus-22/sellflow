"use client";

import { FlaskConical, Inbox, LogOut, Package, Settings, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { load, refresh, useData } from "@/lib/data";
import { formatHour } from "@/lib/time";
import type { Shop } from "@/lib/types";
import { Logo, LogoMark } from "./logo";
import { cn } from "./ui";

const DAY = 24 * 60 * 60 * 1000;

function modeLabel(shop: Shop) {
  if (shop.mode === "off") return "AI off";
  if (shop.mode === "suggest") return "Drafts only";
  return `Night replies on, ${formatHour(shop.closeTime)} to ${formatHour(shop.openTime)}`;
}

function useNavItems() {
  const { data, role } = useData();
  const toReview = data.orders.filter((o) => o.status === "pending_review").length;
  const waiting = data.conversations.filter(
    (c) => c.state === "needs_human" || c.messages.some((m) => m.status === "draft"),
  ).length;
  const items = [
    { href: "/orders", label: "Orders", icon: ShoppingBag, count: toReview },
    { href: "/inbox", label: "Inbox", icon: Inbox, count: waiting },
    { href: "/products", label: "Products", icon: Package, count: 0 },
    { href: "/test", label: "Test chat", icon: FlaskConical, count: 0 },
  ];
  if (role === "owner") items.push({ href: "/settings", label: "Settings", icon: Settings, count: 0 });
  return items;
}

function Banners() {
  const { data, now, status, role } = useData();
  if (status !== "ready") return null;
  const { shop, variants } = data;
  const banners: { text: string; href?: string; link?: string }[] = [];
  if (shop.pageStatus === "reconnect") {
    banners.push({
      text: "Reconnect this Page. Messages are not being sent.",
      ...(role === "owner" ? { href: "/settings", link: "Open Settings" } : {}),
    });
  }
  if (shop.repliesUsed >= shop.monthlyReplyLimit * 0.8) {
    const percent = Math.floor((shop.repliesUsed / shop.monthlyReplyLimit) * 100);
    banners.push({ text: `${percent}% of this month's replies used` });
  }
  if (variants.some((v) => v.active && now - new Date(v.checkedAt).getTime() > DAY)) {
    banners.push({ text: "Stock last checked over 24 hours ago", href: "/products", link: "Update stock" });
  }
  return banners.map((banner) => (
    <div key={banner.text} className="flex min-h-11 items-center gap-2.5 border-b border-line bg-waiting-tint px-4 py-1 text-sm text-waiting lg:px-6">
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      <p className="flex-1">{banner.text}</p>
      {banner.href && (
        <Link href={banner.href} className="inline-flex min-h-11 items-center font-semibold whitespace-nowrap underline underline-offset-4">
          {banner.link}
        </Link>
      )}
    </div>
  ));
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { id } = useParams<{ id?: string }>();
  const { data, status, role, toast } = useData();
  const items = useNavItems();
  const roleName = role === "owner" ? "Owner" : "Moderator";

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nav = (phone: boolean) =>
    items.map(({ href, label, icon: Icon, count }) => {
      const active = pathname.startsWith(href);
      return (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative flex transition-colors",
            phone
              ? "min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium"
              : "min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium",
            active
              ? phone
                ? "text-primary"
                : "bg-primary text-on-primary"
              : cn("text-muted hover:text-ink", !phone && "hover:bg-raised"),
          )}
        >
          <Icon className="size-5" aria-hidden />
          {label}
          {count > 0 && (
            <span
              className={cn(
                "grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-semibold tabular-nums",
                phone ? "absolute top-1.5 left-1/2 ml-1.5" : "ml-auto",
                active && !phone ? "bg-on-primary text-accent" : "bg-primary text-on-primary",
              )}
            >
              {count}
              <span className="sr-only"> waiting</span>
            </span>
          )}
        </Link>
      );
    });

  return (
    <div className="flex min-h-dvh lg:h-dvh">
      <a href="#content" className="sr-only z-50 rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface p-3 lg:flex">
        <Link href="/orders" className="mb-4 flex min-h-12 items-center px-2">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav(false)}
        </nav>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 pl-3">
          <p className="text-sm text-muted">Previewing as {roleName}</p>
          <Link href="/login" aria-label="Sign out" title="Sign out" className="grid size-11 place-items-center rounded-[10px] text-muted hover:bg-raised hover:text-ink">
            <LogOut className="size-5" aria-hidden />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-line bg-page px-4 lg:static lg:px-6">
          <LogoMark className="h-6 w-auto shrink-0 lg:hidden" />
          <div className="min-w-0 flex-1 leading-tight lg:flex lg:items-center lg:justify-between">
            <p className="truncate font-semibold">{data.shop.name}</p>
            <p className="min-h-[1.25em] truncate text-sm text-muted">{status === "loading" ? "" : modeLabel(data.shop)}</p>
          </div>
          <Link href="/login" aria-label="Sign out" className="-mr-3 grid size-11 shrink-0 place-items-center text-muted lg:hidden">
            <LogOut className="size-5" aria-hidden />
          </Link>
        </header>
        <Banners />
        <main id="content" tabIndex={-1} className={cn("flex min-h-0 flex-1 flex-col outline-none lg:overflow-hidden lg:pb-0", !id && "pb-20")}>
          {children}
        </main>
      </div>

      {!id && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
          {nav(true)}
        </nav>
      )}

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 flex justify-center lg:bottom-6 lg:left-64 lg:justify-start">
        {toast && (
          <p key={toast.id} className="rounded-xl bg-ink px-4 py-3 text-center font-medium text-on-primary shadow-lg shadow-black/40">
            {toast.text}
          </p>
        )}
      </div>
    </div>
  );
}
