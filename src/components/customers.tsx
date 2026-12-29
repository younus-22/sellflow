"use client";

import { ChevronDown, Phone, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { money, orderTotal } from "@/lib/orders";
import { RISK_LABEL, customersOf } from "@/lib/sales";
import type { Risk } from "@/lib/sales";
import { formatWhen } from "@/lib/time";
import type { Workspace } from "@/lib/types";
import { Card, Chips, Figures, RiskBadge, StageBadge } from "./sales-ui";
import { Avatar, Button, DataGate, EmptyState, Input, ListSkeleton, OrderBadge, PageBody, buttonClass } from "./ui";

const FILTERS: [Risk | "all", string][] = [["all", "All"], ...(Object.entries(RISK_LABEL) as [Risk, string][])];

export function CustomersPage() {
  const query = useSearchParams().get("q") ?? "";
  return (
    <PageBody title="Customers">
      <DataGate what="your customers" skeleton={<ListSkeleton />}>
        {(data, now) => <CustomerList key={query} data={data} now={now} initial={query} />}
      </DataGate>
    </PageBody>
  );
}

function CustomerList({ data, now, initial }: { data: Workspace; now: number; initial: string }) {
  const [query, setQuery] = useState(initial);
  const [filter, setFilter] = useState<Risk | "all">("all");
  const all = customersOf(data).sort((a, b) => (b.orders[0]?.createdAt ?? "").localeCompare(a.orders[0]?.createdAt ?? ""));
  if (!all.length) return <EmptyState>No customers yet. Each new phone number on an order gets a record here.</EmptyState>;

  const words = query.trim().toLowerCase();
  const shown = all.filter((c) => (filter === "all" || c.risk === filter) && (c.name.toLowerCase().includes(words) || c.phone.includes(words)));

  return (
    <>
      <p className="max-w-[70ch] text-[0.9375rem] text-muted">
        Ratings use finished parcels for each phone number. Reliable means 80% or more received, Call first 50% or more, and Often returns below that. Under 3 parcels is a new customer.
      </p>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <Input type="search" aria-label="Search customers" placeholder="Search by name or phone" className="pl-10" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <Chips label="Filter by rating" value={filter} onChange={setFilter} options={FILTERS} />
      {!shown.length ? (
        <EmptyState
          action={
            <Button
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear search and filter
            </Button>
          }
        >
          No customers match.
        </EmptyState>
      ) : (
        <Card className="p-0!">
          <ul className="divide-y divide-line">
            {shown.map((c) => (
              <li key={c.phone}>
                <details className="group" open={initial === c.phone || undefined}>
                  <summary className="flex list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-raised lg:px-6">
                    <Avatar name={c.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.name}</span>
                      <span className="block text-sm text-muted tabular-nums">{c.phone}</span>
                    </span>
                    <span className="hidden text-sm text-muted tabular-nums sm:block">{money(c.spent)}</span>
                    <RiskBadge risk={c.risk} />
                    <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="flex flex-col gap-4 px-4 pt-2 pb-5 lg:px-6">
                    <Figures
                      items={[
                        ["Received", c.delivered],
                        ["Returned", c.returned],
                        ["Success rate", c.delivered + c.returned ? `${Math.round((c.delivered / (c.delivered + c.returned)) * 100)}%` : "None yet"],
                        ["Total spent", money(c.spent)],
                      ]}
                    />
                    {c.orders.length > 0 && (
                      <ul className="divide-y divide-line rounded-xl bg-raised/60">
                        {c.orders.map((o) => (
                          <li key={o.id}>
                            <Link href={`/orders/${o.id}`} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:bg-raised">
                              <span className="font-semibold">#{o.orderNo}</span>
                              <span className="tabular-nums">{money(orderTotal(o))}</span>
                              <span className="flex-1 text-sm text-muted">{formatWhen(o.createdAt, now)}</span>
                              {o.shipment ? <StageBadge stage={o.shipment.stage} /> : <OrderBadge status={o.status} />}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    <a href={`tel:${c.phone}`} className={buttonClass("secondary", "self-start")}>
                      <Phone className="size-4" aria-hidden />
                      Call
                    </a>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
