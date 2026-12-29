"use client";

import { Truck } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { bookShipments, moveShipment } from "@/lib/data";
import { codAmount, money } from "@/lib/orders";
import { COURIERS, STAGE_LABEL, bookingBlock, customerFor, nextStage } from "@/lib/sales";
import { formatWhen } from "@/lib/time";
import type { Courier, Order, Shipment, Workspace } from "@/lib/types";
import { Card, RiskBadge, SampleNote, StageBadge, useTab } from "./sales-ui";
import { Badge, Button, DataGate, EmptyState, ListSkeleton, PageBody, Section, Select, Tabs, cn } from "./ui";

const TABS = ["ready", "moving", "finished"] as const;

function groupOf(order: Order) {
  if (order.status !== "confirmed") return null;
  if (!order.shipment) return "ready";
  return nextStage(order.shipment.stage) ? "moving" : "finished";
}

export const readyToShip = (orders: Order[]) => orders.filter((o) => groupOf(o) === "ready").length;

function CourierSelect({ value, onChange, id }: { value: Courier; onChange: (c: Courier) => void; id: string }) {
  return (
    <div className="min-w-0 flex-1 sm:max-w-56">
      <label htmlFor={id} className="sr-only">
        Courier
      </label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value as Courier)}>
        {COURIERS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
    </div>
  );
}

const hasPreorder = (order: Order) => order.items.some((i) => i.stockAtSummary === "preorder");

function Timeline({ shipment, now }: { shipment: Shipment; now: number }) {
  return (
    <ol className="flex flex-col">
      {shipment.events.map((event, index) => {
        const last = index === shipment.events.length - 1;
        return (
          <li key={event.stage} className="relative flex gap-3 pb-3 last:pb-0">
            {!last && <span className="absolute top-4 bottom-0 left-[5px] w-0.5 bg-line" aria-hidden />}
            <span className={cn("mt-1.5 size-3 shrink-0 rounded-full", last ? "bg-primary" : "bg-control")} aria-hidden />
            <span className="flex flex-1 flex-wrap justify-between gap-x-4">
              <span className={cn(last && "font-semibold")}>{STAGE_LABEL[event.stage]}</span>
              <span className="text-sm text-muted">{formatWhen(event.at, now)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Parcel({ order, shipment, now }: { order: Order; shipment: Shipment; now: number }) {
  const next = nextStage(shipment.stage);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">
        {shipment.courier} · <span className="tabular-nums">{shipment.trackingId}</span>
        {shipment.stage !== "returned" && (
          <span className="tabular-nums">
            {" "}· {shipment.stage === "delivered" ? "Collected" : "To collect"} {money(codAmount(order))}
          </span>
        )}
      </p>
      <Timeline shipment={shipment} now={now} />
      {next && (
        <div className="border-t border-line pt-3">
          <p className="mb-2 text-sm text-muted">Try a courier update. A connected courier sends these by itself.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => moveShipment(order.id, next)}>Mark as {STAGE_LABEL[next].toLowerCase()}</Button>
            {shipment.stage !== "booked" && (
              <Button variant="danger" onClick={() => moveShipment(order.id, "returned")}>
                Mark as returned
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function BookOne({ order }: { order: Order }) {
  const [courier, setCourier] = useState<Courier>("Steadfast");
  const id = useId();
  const block = bookingBlock(order);
  if (block) return <p className="text-waiting">{block} Record it or remove it above to book a courier.</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted">The rider collects <strong className="font-semibold text-ink tabular-nums">{money(codAmount(order))}</strong>.</p>
      {hasPreorder(order) && <p className="text-waiting">This order has a pre-order item. Book it when the item arrives.</p>}
      <div className="flex flex-wrap gap-2">
        <CourierSelect id={id} value={courier} onChange={setCourier} />
        <Button variant="primary" onClick={() => bookShipments([order.id], courier)}>
          <Truck className="size-4" aria-hidden />
          Book parcel
        </Button>
      </div>
    </div>
  );
}

/** The delivery part of one order. */
export function DeliverySection({ order, now }: { order: Order; now: number }) {
  return (
    <Section title="Delivery" action={order.shipment && <StageBadge stage={order.shipment.stage} />}>
      {order.shipment ? <Parcel order={order} shipment={order.shipment} now={now} /> : <BookOne order={order} />}
    </Section>
  );
}

function BookMany({ orders, data }: { orders: Order[]; data: Workspace }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [courier, setCourier] = useState<Courier>("Steadfast");
  const id = useId();
  const free = orders.filter((o) => !bookingBlock(o)).map((o) => o.id);
  const chosen = picked.filter((p) => free.includes(p));
  const total = orders.filter((o) => chosen.includes(o.id)).reduce((sum, o) => sum + codAmount(o), 0);

  return (
    <>
      <Card className="p-0!">
        <label className="flex min-h-12 items-center gap-3 border-b border-line px-4 font-medium lg:px-6">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            disabled={!free.length}
            checked={free.length > 0 && chosen.length === free.length}
            onChange={(e) => setPicked(e.target.checked ? free : [])}
          />
          Select all
        </label>
        <ul className="divide-y divide-line">
          {orders.map((order) => {
            const block = bookingBlock(order);
            const customer = customerFor(data, order.phone);
            return (
              <li key={order.id} className="flex items-start gap-3 px-4 py-4 lg:px-6">
                <input
                  type="checkbox"
                  aria-label={`Select order #${order.orderNo}`}
                  className="mt-0.5 size-5 shrink-0 accent-primary disabled:opacity-40"
                  disabled={Boolean(block)}
                  checked={chosen.includes(order.id)}
                  onChange={(e) => setPicked(e.target.checked ? [...chosen, order.id] : chosen.filter((c) => c !== order.id))}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <Link href={`/orders/${order.id}?tab=confirmed`} className="font-semibold underline-offset-4 hover:underline">
                      #{order.orderNo} {order.customerName}
                    </Link>
                    <span className="font-semibold tabular-nums">{money(codAmount(order))}</span>
                  </div>
                  <p className="text-[0.9375rem] text-muted">{order.address}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {customer && <RiskBadge risk={customer.risk} />}
                    {hasPreorder(order) && <Badge tone="waiting">Pre-order</Badge>}
                  </div>
                  {block && <p className="mt-2 text-sm text-waiting">{block} Open the order to record it.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="sticky bottom-20 flex flex-wrap items-center gap-2 rounded-2xl bg-surface p-3 shadow-float lg:bottom-3">
        <p className="w-full px-1 text-[0.9375rem] text-muted tabular-nums sm:w-auto sm:flex-1">
          {chosen.length ? `${chosen.length} selected, ${money(total)} to collect` : "Select orders to book"}
        </p>
        <CourierSelect id={id} value={courier} onChange={setCourier} />
        <Button
          variant="primary"
          disabled={!chosen.length}
          onClick={async () => {
            await bookShipments(chosen, courier);
            setPicked([]);
          }}
        >
          Book {chosen.length > 1 ? `${chosen.length} parcels` : "parcel"}
        </Button>
      </div>
    </>
  );
}

const COPY = {
  ready: ["To send", "No orders waiting to be sent. Orders you confirm appear here."],
  moving: ["In transit", "No parcels in transit. Book an order with a courier to follow it here."],
  finished: ["Finished", "No finished deliveries yet."],
} as const;

export function DeliveryPage() {
  const tab = useTab(TABS);
  return (
    <PageBody title="Delivery">
      <DataGate what="your deliveries" skeleton={<ListSkeleton />}>
        {(data, now) => {
          const inTab = (t: string) =>
            data.orders.filter((o) => groupOf(o) === t).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          const orders = inTab(tab);
          return (
            <>
              <SampleNote>No courier is connected yet, so bookings and tracking numbers are examples.</SampleNote>
              <Tabs
                flush
                label="Delivery"
                active={tab}
                items={TABS.map((t) => ({ id: t, label: COPY[t][0], href: `/delivery?tab=${t}`, count: t === "finished" ? undefined : inTab(t).length }))}
              />
              {!orders.length ? (
                <EmptyState>{COPY[tab][1]}</EmptyState>
              ) : tab === "ready" ? (
                <BookMany orders={orders} data={data} />
              ) : (
                orders.map((order) => (
                  <Section
                    key={order.id}
                    title={`#${order.orderNo} ${order.customerName}`}
                    action={<StageBadge stage={order.shipment!.stage} />}
                  >
                    <Parcel order={order} shipment={order.shipment!} now={now} />
                    <Link href={`/orders/${order.id}?tab=confirmed`} className="mt-2 -mb-2 inline-flex min-h-11 items-center font-semibold text-accent underline-offset-4 hover:underline">
                      Open the order
                    </Link>
                  </Section>
                ))
              )}
            </>
          );
        }}
      </DataGate>
    </PageBody>
  );
}
