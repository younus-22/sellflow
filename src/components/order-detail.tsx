"use client";

import { ArrowLeft, ChevronDown, MessageSquare, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { acceptOrderChanges, notify, reviewOrder, sendMessage, updateOrder } from "@/lib/data";
import {
  codAmount,
  confirmationMessage,
  deliveryFor,
  money,
  normalizePhone,
  orderChanges,
  orderTotal,
  paidPrice,
  variantName,
} from "@/lib/orders";
import { REPLY_WINDOW, formatWhen, formatWhenInline } from "@/lib/time";
import type { Order, OrderItem, Workspace } from "@/lib/types";
import { customerFor } from "@/lib/sales";
import { DeliverySection } from "./delivery";
import { AdvanceBox, Bargain, OfferPicker, OrderOffer } from "./order-extras";
import { ordersInTab, useOrderTab } from "./orders-list";
import { ChannelTag, RiskBadge } from "./sales-ui";
import {
  Button,
  DataGate,
  DetailSkeleton,
  Dialog,
  EmptyState,
  Field,
  Input,
  OrderBadge,
  Section,
  Select,
  StockBadge,
  cn,
  Textarea,
  buttonClass,
} from "./ui";

/** Shows the order in the address, or the first one in the list on a computer. */
export function OrderPane() {
  const { id } = useParams<{ id?: string }>();
  const tab = useOrderTab();
  return (
    <DataGate what="this order" skeleton={<DetailSkeleton />}>
      {(data, now) => {
        const order = id ? data.orders.find((o) => o.id === id) : ordersInTab(data.orders, tab)[0];
        if (order) return <OrderDetail key={order.id} order={order} data={data} now={now} />;
        return id ? (
          <EmptyState
            action={
              <Link href="/orders" className={buttonClass()}>
                Back to orders
              </Link>
            }
          >
            This order does not exist, or its customer data was deleted.
          </EmptyState>
        ) : (
          <EmptyState>Choose an order from the list to see its details.</EmptyState>
        );
      }}
    </DataGate>
  );
}

function OrderDetail({ order, data, now }: { order: Order; data: Workspace; now: number }) {
  const router = useRouter();
  const tab = useOrderTab();
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState(order.note);
  const [landed, setLanded] = useState(false);
  const [orderedOpen, setOrderedOpen] = useState(true);

  const { variants, products, shop } = data;
  const convo = data.conversations.find((c) => c.id === order.conversationId);
  const canReply = convo ? now - new Date(convo.lastCustomerMessageAt).getTime() < REPLY_WINDOW : false;
  const toReview = order.status === "pending_review";
  const editable = toReview || order.status === "collecting" || order.status === "awaiting_customer";
  const changes = toReview ? orderChanges(order, variants, products, shop) : [];
  const customer = customerFor(data, order.phone);
  const received = order.advance?.status === "received";

  async function review(status: "confirmed" | "rejected") {
    setRejecting(false);
    // Open this order's own address first, so it stays on screen after it leaves the list.
    router.replace(`/orders/${order.id}?tab=${tab}`, { scroll: false });
    await reviewOrder(order.id, status, status === "rejected" ? reason.trim() : null);
    if (status === "confirmed") setLanded(true);
  }

  return (
    <>
      <div className={cn("mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4 lg:px-6 lg:pt-2 lg:pb-6", toReview && !editing && "pb-52")}>
        <div className="flex items-center gap-2">
          <Link href={`/orders?tab=${tab}`} aria-label="Back to orders" className="-ml-3 grid size-11 shrink-0 place-items-center lg:hidden">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <div className="flex-1">
            <h2 className="text-2xl font-semibold tracking-tight">Order #{order.orderNo}</h2>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
              {formatWhen(order.createdAt, now)}
              {convo && <ChannelTag channel={convo.channel} />}
            </p>
            {toReview && <p className="mt-1 text-sm text-ink">Waiting for you to check this order.</p>}
          </div>
          <span className={landed ? "sf-land inline-flex" : "inline-flex"}>
            <OrderBadge status={order.status} />
          </span>
        </div>

        {order.reviewedAt && (
          <p className="text-muted">
            {order.status === "rejected" ? "Rejected" : "Confirmed"} by {order.reviewedBy}, {formatWhenInline(order.reviewedAt, now)}.
            {order.rejectReason && <span className="text-ink"> Reason: {order.rejectReason}</span>}
          </p>
        )}

        {order.status === "confirmed" && !order.shipment && convo && <ConfirmationMessage key={codAmount(order)} order={order} data={data} canReply={canReply} />}

        {editing ? (
          <EditOrder order={order} data={data} onDone={() => setEditing(false)} />
        ) : (
          <>
            <section className="rounded-2xl bg-surface p-4 shadow-card lg:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2>
                  <button
                    type="button"
                    aria-expanded={orderedOpen}
                    aria-controls="ordered-items"
                    onClick={() => setOrderedOpen((open) => !open)}
                    className={buttonClass("secondary")}
                  >
                    What the customer ordered
                    <ChevronDown className={cn("size-4 transition-transform", orderedOpen && "rotate-180")} aria-hidden />
                  </button>
                </h2>
                {editable && (
                  <Button variant="ghost" className="-mr-3" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" aria-hidden />
                    Change this order
                  </Button>
                )}
              </div>
              <div id="ordered-items" hidden={!orderedOpen}>
              <ul className="divide-y divide-line">
                {order.items.map((item) => {
                  const variant = variants.find((v) => v.id === item.variantId);
                  return (
                    <li key={item.variantId} className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <p className="font-medium">{variant ? variantName(variant, products) : "Unknown product"}</p>
                        <p className="text-muted">Quantity: {item.quantity}</p>
                        <p className="tabular-nums text-muted">
                          Price on this order:{" "}
                          {item.discount ? (
                            <>
                              <s>{money(item.unitPrice)}</s>{" "}
                            </>
                          ) : null}
                          {money(paidPrice(item))} each
                          {item.discount ? ", after you agreed a lower price" : ""}
                        </p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                          <span className="text-muted">Shop stock when they ordered:</span>
                          <StockBadge stock={item.stockAtSummary} />
                          {item.stockAtSummary === "preorder" && variant?.preorderNote}
                        </p>
                      </div>
                      <p className="sm:shrink-0 sm:text-right">
                        <span className="text-sm text-muted sm:block">Line total </span>
                        <span className="font-medium tabular-nums">{money(paidPrice(item) * item.quantity)}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
              <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 border-t border-line pt-3 tabular-nums">
                <dt className="text-muted">Delivery charge</dt>
                <dd className="text-right">{money(order.delivery)}</dd>
                <OrderOffer order={order} editable={editable} />
                <dt className="text-lg font-semibold">Total for this order</dt>
                <dd className="text-right text-lg font-semibold">{money(orderTotal(order))}</dd>
                {received && (
                  <>
                    <dt className="text-muted">Left to collect on delivery</dt>
                    <dd className="text-right font-semibold">{money(codAmount(order))}</dd>
                  </>
                )}
              </dl>
              {editable && <OfferPicker order={order} data={data} />}
              <Bargain order={order} data={data} />
              <AdvanceBox order={order} data={data} canReply={canReply} />
              </div>
            </section>

            {toReview && changes.length > 0 && (
              <div role="alert" className="rounded-2xl bg-waiting-tint p-4">
                <p className="font-semibold text-waiting">The shop price or stock changed</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {changes.map((change) => (
                    <li key={change.label}>
                      <p>{change.label.replace(/: price$/, ", price").replace(/: stock$/, ", stock")}</p>
                      <p className="tabular-nums text-ink">
                        Customer was told {change.before}. It is {change.after} now.
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {order.status === "confirmed" && <DeliverySection order={order} now={now} />}

            <Section title="Customer">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {order.customerName}
                    {customer && <RiskBadge risk={customer.risk} />}
                  </p>
                  <p className="text-muted tabular-nums">{order.phone}</p>
                  {customer && customer.delivered + customer.returned > 0 && (
                    <Link href={`/customers?q=${order.phone}`} className="text-[0.9375rem] text-muted underline-offset-4 hover:text-ink hover:underline">
                      Received {customer.delivered} of {customer.delivered + customer.returned} past parcels
                    </Link>
                  )}
                </div>
                <a href={`tel:${order.phone}`} className={buttonClass()}>
                  <Phone className="size-4" aria-hidden />
                  Call
                </a>
              </div>
              <p className="mt-3">{order.address}</p>
              <p className="text-muted">{order.insideDhaka ? "Inside Dhaka" : "Outside Dhaka"}</p>
              <Link href={`/inbox/${order.conversationId}?tab=all`} className="mt-1 -mb-2 inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline">
                <MessageSquare className="size-4" aria-hidden />
                Open the chat
              </Link>
            </Section>
          </>
        )}

        <Section title="Internal note">
          <Field label="Only your team sees this">
            {(props) => <Textarea {...props} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          {note !== order.note && (
            <Button
              className="mt-3"
              onClick={async () => {
                await updateOrder(order.id, { note });
                notify("Note saved");
              }}
            >
              Save note
            </Button>
          )}
        </Section>
      </div>

      {toReview && !editing && (
        <div className="sticky bottom-0 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:mx-auto lg:w-[calc(100%-3rem)] lg:max-w-[45rem] lg:rounded-2xl lg:border-0 lg:p-3 lg:shadow-float">
          <div className="mx-auto max-w-3xl">
            <p className="mb-3 text-sm font-medium text-ink">
              {changes.length > 0
                ? "Next step: accept the new price or stock, then confirm."
                : order.offeredPrice
                  ? "Next step: answer the price the customer asked for, then confirm."
                  : "Next step: confirm this order, or reject it."}
            </p>
            {changes.length > 0 && (
              <Button
                className="mb-3 w-full"
                onClick={async () => {
                  await acceptOrderChanges(order.id);
                  notify("Order updated to the current price and stock");
                }}
              >
                Accept the change
              </Button>
            )}
            <div className="flex gap-3">
              <Button variant="danger" onClick={() => setRejecting(true)}>
                Reject this order
              </Button>
              <Button variant="primary" className="flex-1" disabled={changes.length > 0} onClick={() => review("confirmed")}>
                Confirm this order
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={rejecting} onClose={() => setRejecting(false)} title={`Reject order #${order.orderNo}?`}>
        <Field label="Reason" hint="Your team sees this. The customer does not.">
          {(props) => <Input {...props} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} />}
        </Field>
        <div className="mt-5 flex justify-end gap-3">
          <Button onClick={() => setRejecting(false)}>Keep order</Button>
          <Button variant="danger" disabled={!reason.trim()} onClick={() => review("rejected")}>
            Reject order
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function ConfirmationMessage({ order, data, canReply }: { order: Order; data: Workspace; canReply: boolean }) {
  const [text, setText] = useState(() => confirmationMessage(order));
  const convo = data.conversations.find((c) => c.id === order.conversationId);
  const sent = convo?.messages.some((m) => m.kind === "order_confirmed");

  if (sent) return <p className="text-good">Confirmation message sent to the customer.</p>;
  if (!canReply) {
    return <p className="text-muted">Reply time has ended for this chat. Call the customer to tell them the order is confirmed.</p>;
  }
  return (
    <Section title="Tell the customer">
      <Field label="Confirmation message" hint="Nothing is sent until you press Send.">
        {(props) => <Textarea {...props} rows={3} value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <Button
        variant="primary"
        className="mt-3"
        disabled={!text.trim() || text.length >= 2000}
        onClick={() => sendMessage(order.conversationId, text.trim(), "order_confirmed")}
      >
        Send message
      </Button>
    </Section>
  );
}

function EditOrder({ order, data, onDone }: { order: Order; data: Workspace; onDone: () => void }) {
  const { variants, products, shop } = data;
  const [name, setName] = useState(order.customerName);
  const [phone, setPhone] = useState(order.phone);
  const [address, setAddress] = useState(order.address);
  const [insideDhaka, setInsideDhaka] = useState(order.insideDhaka);
  const [items, setItems] = useState<OrderItem[]>(order.items);
  const [tried, setTried] = useState(false);

  const used = new Set(items.map((i) => i.variantId));
  const free = variants.filter((v) => v.active && v.stock !== "out_of_stock" && !used.has(v.id));
  const toItem = (variantId: string, quantity: number): OrderItem => {
    const variant = variants.find((v) => v.id === variantId)!;
    return { variantId, quantity, unitPrice: variant.price, stockAtSummary: variant.stock };
  };
  const change = (index: number, item: OrderItem) => setItems(items.map((old, i) => (i === index ? item : old)));

  const cleanPhone = normalizePhone(phone);
  const badQuantity = items.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 20);
  const valid = name.trim() && address.trim() && cleanPhone && !badQuantity;
  const delivery = insideDhaka === order.insideDhaka ? order.delivery : deliveryFor(shop, insideDhaka);
  const changed = items !== order.items || delivery !== order.delivery;

  async function save() {
    setTried(true);
    if (!valid || !cleanPhone) return;
    await updateOrder(order.id, {
      customerName: name.trim(),
      phone: cleanPhone,
      address: address.trim(),
      insideDhaka,
      items,
      delivery,
      offer: changed ? undefined : order.offer,
    });
    notify(changed && order.offer ? "Order saved. Apply the offer again if needed." : "Order saved");
    onDone();
  }

  return (
    <Section title="Edit order">
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {items.map((item, index) => {
            const current = variants.find((v) => v.id === item.variantId);
            return (
              <li key={item.variantId} className="grid grid-cols-[1fr_5.5rem_auto] items-end gap-2">
                <Field label={`Item ${index + 1}`} className="min-w-0">
                  {(props) => (
                    <Select {...props} value={item.variantId} onChange={(e) => change(index, toItem(e.target.value, item.quantity))}>
                      {[...(current ? [current] : []), ...free].map((v) => (
                        <option key={v.id} value={v.id}>
                          {variantName(v, products)} ({money(v.price)})
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Quantity">
                  {(props) => (
                    <Input
                      {...props}
                      type="number"
                      min={1}
                      max={20}
                      value={item.quantity || ""}
                      onChange={(e) => change(index, { ...item, quantity: Number(e.target.value) })}
                    />
                  )}
                </Field>
                <button
                  type="button"
                  aria-label={`Remove item ${index + 1}`}
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, i) => i !== index))}
                  className="grid size-11 place-items-center rounded-xl text-muted hover:bg-raised hover:text-bad disabled:opacity-40"
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
        {badQuantity && <p className="text-sm text-bad">Quantity must be between 1 and 20.</p>}
        <Button className="self-start" disabled={!free.length} onClick={() => setItems([...items, toItem(free[0].id, 1)])}>
          <Plus className="size-4" aria-hidden />
          Add item
        </Button>

        <Field label="Name" error={tried && !name.trim() ? "Enter the customer's name." : null}>
          {(props) => <Input {...props} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Phone" error={tried && !cleanPhone ? "Enter an 11-digit mobile number that starts with 01." : null}>
          {(props) => <Input {...props} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <Field label="Full address" error={tried && !address.trim() ? "Enter the delivery address." : null}>
          {(props) => <Textarea {...props} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />}
        </Field>
        <Field label="Delivery area">
          {(props) => (
            <Select {...props} value={insideDhaka ? "in" : "out"} onChange={(e) => setInsideDhaka(e.target.value === "in")}>
              <option value="in">Inside Dhaka ({money(shop.deliveryInsideDhaka)})</option>
              <option value="out">Outside Dhaka ({money(shop.deliveryOutsideDhaka)})</option>
            </Select>
          )}
        </Field>

        {changed && order.offer && <p className="text-sm text-waiting">Saving removes the {order.offer.name} offer. You can apply it again after.</p>}
        <p className="flex justify-between border-t border-line pt-3 text-lg font-semibold tabular-nums">
          <span>New total</span>
          <span>{money(orderTotal({ items, delivery, offer: changed ? undefined : order.offer }))}</span>
        </p>
        <div className="flex justify-end gap-3">
          <Button onClick={onDone}>Cancel</Button>
          <Button variant="primary" onClick={save}>
            Save order
          </Button>
        </div>
      </div>
    </Section>
  );
}
