"use client";

import { Moon } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { money, orderChanges, orderTotal, variantName } from "@/lib/orders";
import { customersOf } from "@/lib/sales";
import type { Customer } from "@/lib/sales";
import { formatWhen, lastNight } from "@/lib/time";
import { StageBadge } from "./sales-ui";
import type { Order, Workspace } from "@/lib/types";
import { Avatar, Badge, DataGate, EmptyState, ListSkeleton, Skeleton, SplitView, Tabs, cn } from "./ui";

const TABS = {
  review: { label: "To review", status: "pending_review", empty: "No orders to review. New night orders appear here." },
  confirmed: { label: "Confirmed", status: "confirmed", empty: "No confirmed orders yet. Orders you confirm appear here." },
  rejected: { label: "Rejected", status: "rejected", empty: "No rejected orders. Orders you reject appear here with the reason." },
} as const;
type Tab = keyof typeof TABS;

export function useOrderTab(): Tab {
  const tab = useSearchParams().get("tab");
  return tab && tab in TABS ? (tab as Tab) : "review";
}

export function ordersInTab(orders: Order[], tab: Tab): Order[] {
  const oldestFirst = tab === "review" ? 1 : -1;
  return orders
    .filter((o) => o.status === TABS[tab].status)
    .sort((a, b) => oldestFirst * a.createdAt.localeCompare(b.createdAt));
}

function LastNight({ data, now }: { data: Workspace; now: number }) {
  const { start, end } = lastNight(now, data.shop.openTime, data.shop.closeTime);
  const inside = (at: string) => {
    const ms = new Date(at).getTime();
    return ms >= start && ms < end;
  };
  const chats = data.conversations.filter((c) => c.messages.some((m) => m.author === "customer" && inside(m.sentAt)));
  const stats = [
    { value: chats.length, label: "chats", href: "/inbox?tab=all" },
    { value: data.orders.filter((o) => inside(o.createdAt)).length, label: "orders", href: "/orders" },
    { value: chats.filter((c) => c.state === "needs_human").length, label: "need you", href: "/inbox" },
  ];
  return (
    <section aria-labelledby="last-night" className="mx-4 mt-3 rounded-2xl bg-primary-tint p-1.5">
      <h2 id="last-night" className="flex items-center gap-2 px-3 pt-2 text-sm font-semibold text-accent">
        <Moon className="size-4" aria-hidden />
        Last night
      </h2>
      <div className="grid grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="group/stat flex flex-col rounded-xl px-3 py-2 transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-surface hover:shadow-card">
            <span className="text-2xl font-semibold tabular-nums transition-colors group-hover/stat:text-primary-strong">{stat.value}</span>
            <span className="text-[0.9375rem] text-muted">{stat.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function OrderRow({ order, data, customer, now, href, state }: { order: Order; data: Workspace; customer?: Customer; now: number; href: string; state: "open" | "preview" | null }) {
  const names = order.items.map((item) => {
    const variant = data.variants.find((v) => v.id === item.variantId);
    return `${variant ? variantName(variant, data.products) : "Unknown product"} × ${item.quantity}`;
  });
  const changed = order.status === "pending_review" && orderChanges(order, data.variants, data.products, data.shop).length > 0;
  return (
    <li>
      <Link
        href={href}
        aria-current={state === "open" ? "page" : undefined}
        className={cn(
          "group/row flex items-start gap-3 rounded-xl p-3 transition duration-200 ease-out hover:translate-x-1 hover:bg-raised",
          state === "open" && "bg-raised",
          state === "preview" && "lg:bg-raised",
        )}
      >
        <Avatar name={order.customerName} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate font-semibold">{order.customerName}</p>
            <p className="font-semibold tabular-nums">{money(orderTotal(order))}</p>
          </div>
          {names.map((name) => (
            <p key={name} className="truncate text-[0.9375rem] text-muted">
              {name}
            </p>
          ))}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className="tabular-nums">
              #{order.orderNo}, {formatWhen(order.createdAt, now)}
            </span>
            {order.items.some((i) => i.stockAtSummary === "preorder") && <Badge tone="waiting">Pre-order</Badge>}
            {changed && <Badge tone="bad">Price or stock changed</Badge>}
            {order.status === "pending_review" && customer?.risk === "risky" && <Badge tone="bad">Often returns</Badge>}
            {order.advance?.status === "proof_sent" && <Badge tone="waiting">Check payment</Badge>}
            {order.shipment && <StageBadge stage={order.shipment.stage} />}
            {order.offeredPrice && <span className="text-ink">Offered {money(order.offeredPrice)}</span>}
          </div>
        </div>
      </Link>
    </li>
  );
}

export function OrdersLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const tab = useOrderTab();
  const list = (
    <>
      <h1 className="px-5 pt-5 text-2xl font-semibold tracking-tight">Orders</h1>
      <DataGate
        what="your orders"
        skeleton={
          <>
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
            <ListSkeleton />
          </>
        }
      >
        {(data, now) => {
          const orders = ordersInTab(data.orders, tab);
          const customers = customersOf(data);
          return (
            <>
              <LastNight data={data} now={now} />
              <Tabs
                label="Orders"
                active={tab}
                items={Object.entries(TABS).map(([key, value]) => ({
                  id: key,
                  label: value.label,
                  href: `/orders?tab=${key}`,
                  count: key === "review" ? ordersInTab(data.orders, "review").length : undefined,
                }))}
              />
              {orders.length ? (
                <ul className="flex flex-col gap-0.5 px-2 pb-3">
                  {orders.map((order, index) => (
                    <OrderRow
                      key={order.id}
                      order={order}
                      data={data}
                      customer={customers.find((c) => c.phone === order.phone)}
                      now={now}
                      href={`/orders/${order.id}?tab=${tab}`}
                      state={order.id === id ? "open" : !id && index === 0 ? "preview" : null}
                    />
                  ))}
                </ul>
              ) : (
                <EmptyState>{TABS[tab].empty}</EmptyState>
              )}
            </>
          );
        }}
      </DataGate>
    </>
  );
  return (
    <SplitView detailOpen={Boolean(id)} list={list}>
      {children}
    </SplitView>
  );
}
