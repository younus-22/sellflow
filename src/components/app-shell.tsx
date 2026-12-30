"use client";

import { BellRing, FlaskConical, Inbox, LayoutGrid, LogOut, Megaphone, Moon, Package, Settings, ShoppingBag, Tag, TriangleAlert, Truck, Users } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { load, refresh, useData } from "@/lib/data";
import { dueFollowUps } from "@/lib/sales";
import { formatHour } from "@/lib/time";
import type { Shop } from "@/lib/types";
import { readyToShip } from "./delivery";
import { Logo, LogoMark } from "./logo";
import { ThemeMenu, ThemeSwitch } from "./theme-switch";
import { Dialog, cn } from "./ui";

const DAY = 24 * 60 * 60 * 1000;

function modeLabel(shop: Shop) {
  if (shop.mode === "off") return "AI off";
  if (shop.mode === "suggest") return "Drafts only";
  return `Night replies on, ${formatHour(shop.closeTime)} to ${formatHour(shop.openTime)}`;
}

function useNavItems() {
  const { data, now, role } = useData();
  const toReview = data.orders.filter((o) => o.status === "pending_review").length;
  const waiting = data.conversations.filter(
    (c) => c.state === "needs_human" || c.messages.some((m) => m.status === "draft"),
  ).length;
  const items = [
    { href: "/orders", label: "Orders", icon: ShoppingBag, count: toReview },
    { href: "/inbox", label: "Inbox", icon: Inbox, count: waiting },
    { href: "/follow-ups", label: "Follow-ups", icon: BellRing, count: dueFollowUps(data, now).length },
    { href: "/delivery", label: "Delivery", icon: Truck, count: readyToShip(data.orders) },
    { href: "/customers", label: "Customers", icon: Users, count: 0, group: true },
    { href: "/products", label: "Products", icon: Package, count: 0 },
    { href: "/offers", label: "Offers", icon: Tag, count: 0 },
    { href: "/marketing", label: "Marketing", icon: Megaphone, count: 0 },
    { href: "/test", label: "Test chat", icon: FlaskConical, count: 0, group: true },
  ];
  if (role === "owner") items.push({ href: "/settings", label: "Settings", icon: Settings, count: 0 });
  return items;
}
type NavItem = ReturnType<typeof useNavItems>[number];

const PHONE_ITEM = "group/nav relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition duration-200 ease-out";
const DESKTOP_ITEM = "group/nav flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 font-medium";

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
    <div key={banner.text} className="flex min-h-11 items-center gap-2.5 border-b border-line bg-waiting-tint px-4 py-1 text-sm text-waiting lg:mr-3 lg:mb-3 lg:rounded-xl lg:border-0">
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
  const [more, setMore] = useState(false);
  const phoneHrefs = ["/orders", "/inbox", "/test", "/delivery"];
  const phoneItems = phoneHrefs.map((href) => items.find((item) => item.href === href)).filter((item) => item !== undefined);
  const moreItems = items.filter((item) => !phoneHrefs.includes(item.href));
  const inMore = moreItems.some((item) => pathname.startsWith(item.href));
  const roleName = role === "owner" ? "Owner" : "Moderator";

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nav = (list: NavItem[], phone: boolean) =>
    list.map(({ href, label, icon: Icon, count, group }) => {
      const active = pathname.startsWith(href);
      return (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          onClick={() => setMore(false)}
          className={cn(
            "relative",
            phone ? PHONE_ITEM : cn(DESKTOP_ITEM, "transition duration-200 ease-out", group && "mt-3"),
            active
              ? cn("text-ink", !phone && "bg-surface shadow-card")
              : cn("text-muted hover:text-ink", !phone && "hover:translate-x-1 hover:bg-ink/5"),
          )}
        >
          <span className={cn(phone && "grid h-8 w-14 place-items-center rounded-full transition-colors", phone && active && "bg-primary-tint")}>
            <Icon className={cn("size-5 transition duration-200 ease-out group-hover/nav:scale-115 group-hover/nav:-rotate-6", active && "text-primary-strong")} aria-hidden />
          </span>
          {label}
          {count > 0 && (
            <span
              className={cn(
                "grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-semibold tabular-nums",
                "bg-primary text-on-primary",
                phone ? "absolute top-1 left-1/2 ml-1.5" : "ml-auto",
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

      <aside className="hidden w-60 shrink-0 flex-col p-3 lg:flex">
        <Link href="/orders" className="mb-2 flex min-h-12 shrink-0 items-center px-2">
          <Logo />
        </Link>
        <nav aria-label="Main" className="-mx-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-2 [scrollbar-width:thin]">
          {nav(items, false)}
        </nav>
        <ThemeSwitch className="my-2 shrink-0" />
        <div className="flex items-center justify-between gap-2 pl-3">
          <p className="text-sm text-muted">Previewing as {roleName}</p>
          <Link href="/login" aria-label="Sign out" title="Sign out" className="grid size-11 place-items-center rounded-xl group/out text-muted transition-colors hover:bg-ink/5 hover:text-ink">
            <LogOut className="size-5 transition duration-200 group-hover/out:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:static lg:min-h-16 lg:border-0 lg:bg-transparent lg:pr-3 lg:pl-1">
          <LogoMark className="h-6 w-auto shrink-0 lg:hidden" />
          <div className="min-w-0 flex-1 leading-tight lg:flex lg:items-center lg:justify-between">
            <p className="truncate font-semibold lg:text-lg">{data.shop.name}</p>
            <p className="flex min-h-[1.25em] items-center gap-2 text-sm text-muted lg:rounded-full lg:bg-surface lg:px-4 lg:py-2 lg:font-medium lg:text-ink lg:shadow-card">
              {status !== "loading" && (
                <>
                  <Moon className="hidden size-4 shrink-0 text-primary-strong lg:block" aria-hidden />
                  <span className="truncate">{modeLabel(data.shop)}</span>
                </>
              )}
            </p>
          </div>
          <ThemeMenu className="-mr-3 lg:hidden" />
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
          {nav(phoneItems, true)}
          <button type="button" aria-haspopup="dialog" aria-expanded={more} onClick={() => setMore(true)} className={cn(PHONE_ITEM, inMore ? "text-ink" : "text-muted hover:text-ink")}>
            <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-colors", inMore && "bg-primary-tint")}>
              <LayoutGrid className={cn("size-5", inMore && "text-primary-strong")} aria-hidden />
            </span>
            More
          </button>
        </nav>
      )}

      <Dialog open={more && !id} onClose={() => setMore(false)} title="More">
        <nav aria-label="More" className="-mx-2 flex flex-col gap-1">
          {nav(moreItems.map((item) => ({ ...item, group: false })), false)}
        </nav>
      </Dialog>

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 flex justify-center lg:bottom-6 lg:left-64 lg:justify-start">
        {toast && (
          <p key={toast.id} className="rounded-xl bg-ink px-4 py-3 text-center font-medium text-surface shadow-float transition duration-200 ease-out starting:translate-y-3 starting:opacity-0">
            {toast.text}
          </p>
        )}
      </div>
    </div>
  );
}
