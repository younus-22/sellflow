"use client";

import { useState } from "react";
import { appendMessage, notify, updateOrder } from "@/lib/data";
import { money, orderTotal } from "@/lib/orders";
import { advanceFor, advanceMessage, offerDiscount, wholeNumber } from "@/lib/sales";
import type { Advance, Order, Workspace } from "@/lib/types";
import { Badge, Button, Field, Input, Select } from "./ui";

/** Offer on an order that is still open. */
export function OrderOffer({ order, editable }: { order: Order; editable: boolean }) {
  if (order.offer) {
    return (
      <>
        <dt className="flex flex-wrap items-center gap-x-3 text-good">
          {order.offer.name}
          {editable && (
            <button type="button" className="min-h-8 text-sm text-muted underline underline-offset-4 hover:text-ink" onClick={() => updateOrder(order.id, { offer: undefined })}>
              Remove
            </button>
          )}
        </dt>
        <dd className="text-right text-good">−{money(order.offer.discount)}</dd>
      </>
    );
  }
  return null;
}

export function OfferPicker({ order, data }: { order: Order; data: Workspace }) {
  const [pick, setPick] = useState("");
  if (order.offer) return null;
  const usable = data.offers
    .filter((o) => o.active)
    .map((o) => ({ offer: o, discount: offerDiscount(o, order, data.variants) }))
    .filter((o) => o.discount > 0);
  if (!usable.length) return null;
  const chosen = usable.find((u) => u.offer.id === pick) ?? usable[0];
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <div className="min-w-48 flex-1">
        <Select aria-label="Offer" value={chosen.offer.id} onChange={(e) => setPick(e.target.value)}>
          {usable.map(({ offer, discount }) => (
            <option key={offer.id} value={offer.id}>
              {offer.name} (−{money(discount)})
            </option>
          ))}
        </Select>
      </div>
      <Button onClick={() => updateOrder(order.id, { offer: { name: chosen.offer.name, discount: chosen.discount } })}>Apply offer</Button>
    </div>
  );
}

/** Decide on the price a customer asked for. Works on single-item orders. */
export function Bargain({ order, data }: { order: Order; data: Workspace }) {
  const item = order.items[0];
  const asked = order.offeredPrice;
  const variant = data.variants.find((v) => v.id === item?.variantId);
  const floor = data.products.find((p) => p.id === variant?.productId)?.minPrice ?? null;
  const open = order.status === "pending_review" && asked && order.items.length === 1 && asked < item.unitPrice;
  const [text, setText] = useState(String(asked ?? ""));
  if (!open) return null;

  const price = wholeNumber(text);
  const error = !price ? "Enter a whole number." : price >= item.unitPrice ? `Enter less than ${money(item.unitPrice)}.` : null;
  const below = !error && floor !== null && price! < floor;

  return (
    <div className="mt-4 rounded-xl bg-waiting-tint/60 p-4">
      <p className="font-semibold">Price the customer asked to pay</p>
      <p className="mt-1 text-[0.9375rem] text-ink">
        {order.customerName} asked to pay {money(asked)} for one. This order is {money(item.unitPrice)} each.
      </p>
      <p className="mb-3 mt-1 text-[0.9375rem] text-ink">
        {floor ? `Your lowest price for this product is ${money(floor)}.` : "The automatic helper will not bargain on this product, so you decide."}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Price you agree for one (৳)" error={error} className="min-w-44 flex-1 sm:max-w-56">
          {(props) => <Input {...props} inputMode="numeric" value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <Button
          disabled={Boolean(error)}
          onClick={async () => {
            await updateOrder(order.id, { items: [{ ...item, discount: item.unitPrice - price! }], offeredPrice: null, offer: undefined });
            notify(`Price set to ${money(price!)}`);
          }}
        >
          Use this lower price
        </Button>
        <Button variant="ghost" onClick={() => updateOrder(order.id, { offeredPrice: null })}>
          Keep {money(item.unitPrice)}
        </Button>
      </div>
      {below && <p className="mt-2 text-sm font-medium text-bad">This is below your lowest price.</p>}
      {order.offer && <p className="mt-2 text-sm text-muted">Agreeing removes the {order.offer.name} offer.</p>}
    </div>
  );
}

const STATUS: Record<Advance["status"], ["waiting" | "good" | "bad", string]> = {
  requested: ["waiting", "Waiting for payment"],
  proof_sent: ["waiting", "Check payment"],
  received: ["good", "Received"],
  not_received: ["bad", "Not received"],
};

export function AdvanceBox({ order, data, canReply }: { order: Order; data: Workspace; canReply: boolean }) {
  const advance = order.advance;
  const suggested = advanceFor(data.shop, order);
  const [text, setText] = useState(String(suggested || order.delivery || ""));
  const [asking, setAsking] = useState(false);
  const open = !order.shipment && (order.status === "pending_review" || order.status === "confirmed");

  if (!advance) {
    if (!open) return null;
    const amount = wholeNumber(text);
    const error = !amount ? "Enter a whole number." : amount > orderTotal(order) ? "The advance is more than the total." : null;
    const request = async (send: boolean) => {
      if (send) await appendMessage(order.conversationId, advanceMessage(data.shop, order, amount!), "text");
      await updateOrder(order.id, { advance: { amount: amount!, wallet: data.shop.advanceWallet, status: "requested", transactionId: null } });
      setAsking(false);
      notify(send ? "Advance request sent" : "Advance added");
    };
    return (
      <div className="mt-4 border-t border-line pt-3">
        {!asking ? (
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="text-[0.9375rem] text-muted">{suggested ? `This area usually needs ${money(suggested)} paid in advance.` : "No advance payment on this order."}</p>
            <Button variant="ghost" className="-mr-3" onClick={() => setAsking(true)}>
              Ask for advance payment
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Field
              label={`Advance by ${data.shop.advanceWallet} (৳)`}
              error={error}
              hint={canReply && amount ? `Message: "${advanceMessage(data.shop, order, amount)}"` : "Reply time has ended, so call the customer to ask."}
            >
              {(props) => <Input {...props} inputMode="numeric" className="sm:max-w-48" value={text} onChange={(e) => setText(e.target.value)} />}
            </Field>
            <div className="flex flex-wrap gap-2">
              {canReply && (
                <Button variant="primary" disabled={Boolean(error)} onClick={() => request(true)}>
                  Send request
                </Button>
              )}
              <Button disabled={Boolean(error)} onClick={() => request(false)}>
                {canReply ? "Add without sending" : "Add advance"}
              </Button>
              <Button variant="ghost" onClick={() => setAsking(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const [tone, label] = STATUS[advance.status];
  const mark = (status: Advance["status"]) => updateOrder(order.id, { advance: { ...advance, status } });
  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          Advance by {advance.wallet}: <strong className="font-semibold tabular-nums">{money(advance.amount)}</strong>
        </p>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {advance.transactionId && (
        <p className="mt-1 text-[0.9375rem] text-muted">
          Transaction ID <span className="font-medium text-ink tabular-nums">{advance.transactionId}</span>
          {advance.status === "proof_sent" && `. Check your ${advance.wallet} account before you mark it received.`}
        </p>
      )}
      {open && advance.status !== "received" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => mark("received")}>Mark received</Button>
          {advance.status === "proof_sent" && (
            <Button variant="danger" onClick={() => mark("not_received")}>
              Not received
            </Button>
          )}
          <Button variant="ghost" onClick={() => updateOrder(order.id, { advance: undefined })}>
            Remove advance
          </Button>
        </div>
      )}
    </div>
  );
}
