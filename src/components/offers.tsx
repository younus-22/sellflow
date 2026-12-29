"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteOffer, saveOffer, toggleOffer, useData } from "@/lib/data";
import { money } from "@/lib/orders";
import { OFFER_LABEL, describeOffer, wholeNumber } from "@/lib/sales";
import type { AdvanceRule, Offer, OfferKind, Product } from "@/lib/types";
import { Card, IconButton } from "./sales-ui";
import { Button, DataGate, Dialog, EmptyState, Field, Input, ListSkeleton, PageBody, Section, Select, Switch, buttonClass } from "./ui";

const ruleText = (rule: AdvanceRule, delivery: number) =>
  rule.kind === "none" ? "No advance" : rule.kind === "delivery" ? `Delivery charge (${money(delivery)})` : money(rule.amount);

export function OffersPage() {
  const [form, setForm] = useState<Offer | "new" | null>(null);
  const [removing, setRemoving] = useState<Offer | null>(null);
  const { role, status } = useData();

  return (
    <PageBody
      title="Offers"
      action={
        status === "ready" &&
        !form && (
          <Button variant="primary" onClick={() => setForm("new")}>
            <Plus className="size-4" aria-hidden />
            New offer
          </Button>
        )
      }
    >
      <DataGate what="your offers" skeleton={<ListSkeleton />}>
        {({ offers, products, shop }) => (
          <>
            <p className="max-w-[70ch] text-[0.9375rem] text-muted">You can apply one running offer to an order before you confirm it.</p>
            {form && <OfferForm key={form === "new" ? "new" : form.id} offer={form === "new" ? null : form} products={products} onDone={() => setForm(null)} />}
            {!offers.length && !form && <EmptyState>No offers yet. Create a discount or free delivery deal for your shop.</EmptyState>}
            {offers.length > 0 && (
              <Card className="p-0!">
                <ul className="divide-y divide-line">
                  {offers.map((offer) => (
                    <li key={offer.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 lg:px-6">
                      <div className="min-w-52 flex-1 py-1">
                        <h2 className="font-semibold wrap-anywhere">{offer.name}</h2>
                        <p className="text-[0.9375rem] text-muted">{describeOffer(offer, products)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="mr-2 w-36">
                          <Switch label={offer.active ? "Running" : "Paused"} checked={offer.active} onChange={(on) => toggleOffer(offer.id, on)} />
                        </div>
                        <IconButton label={`Edit ${offer.name}`} onClick={() => setForm(offer)}>
                          <Pencil className="size-4" aria-hidden />
                        </IconButton>
                        <IconButton label={`Delete ${offer.name}`} onClick={() => setRemoving(offer)}>
                          <Trash2 className="size-4" aria-hidden />
                        </IconButton>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Section
              title="Advance payments"
              action={
                role === "owner" && (
                  <Link href="/settings#advance" className={buttonClass("ghost", "-mr-3")}>
                    Change
                  </Link>
                )
              }
            >
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
                <dt className="text-muted">Inside Dhaka</dt>
                <dd>{ruleText(shop.advanceInsideDhaka, shop.deliveryInsideDhaka)}</dd>
                <dt className="text-muted">Outside Dhaka</dt>
                <dd>{ruleText(shop.advanceOutsideDhaka, shop.deliveryOutsideDhaka)}</dd>
                <dt className="text-muted">Paid to</dt>
                <dd className="tabular-nums">
                  {shop.advanceWallet} {shop.advanceNumber}
                </dd>
              </dl>
              <p className="mt-3 text-sm text-muted">Ask for an advance and check payments on each order.</p>
            </Section>

            <Dialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete this offer?">
              <p className="text-muted">{removing?.name} will be deleted. Orders that already use it keep their discount.</p>
              <div className="mt-5 flex justify-end gap-3">
                <Button onClick={() => setRemoving(null)}>Keep offer</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (removing) deleteOffer(removing.id);
                    setRemoving(null);
                  }}
                >
                  Delete offer
                </Button>
              </div>
            </Dialog>
          </>
        )}
      </DataGate>
    </PageBody>
  );
}

function OfferForm({ offer, products, onDone }: { offer: Offer | null; products: Product[]; onDone: () => void }) {
  const [name, setName] = useState(offer?.name ?? "");
  const [kind, setKind] = useState<OfferKind>(offer?.kind ?? "percent");
  const [value, setValue] = useState(offer?.value ? String(offer.value) : "");
  const [minItems, setMinItems] = useState(String(offer?.minItems && offer.minItems > 1 ? offer.minItems : 2));
  const [productId, setProductId] = useState(offer?.productId ?? "");

  const amount = wholeNumber(value);
  const count = wholeNumber(minItems);
  const valueError = kind === "free_delivery" ? null : !amount ? "Enter a whole number above 0." : kind === "percent" && amount > 90 ? "Enter 90 or less." : null;
  const countError = kind === "multi_buy" && (!count || count < 2) ? "Enter 2 or more." : null;
  const valid = name.trim() && !valueError && !countError;

  const draft: Omit<Offer, "id"> = {
    name: name.trim(),
    kind,
    value: kind === "free_delivery" ? 0 : (amount ?? 0),
    minItems: kind === "multi_buy" ? (count ?? 2) : 1,
    productId: productId || null,
    active: offer?.active ?? true,
  };

  return (
    <Section title={offer ? "Edit offer" : "New offer"}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name">{(p) => <Input {...p} autoFocus maxLength={50} value={name} onChange={(e) => setName(e.target.value)} placeholder="Eid sale" />}</Field>
        <Field label="Type">
          {(p) => (
            <Select {...p} value={kind} onChange={(e) => setKind(e.target.value as OfferKind)}>
              {Object.entries(OFFER_LABEL).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {kind !== "free_delivery" && (
          <Field label={kind === "percent" ? "Discount (%)" : "Discount (৳)"} error={value ? valueError : null}>
            {(p) => <Input {...p} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />}
          </Field>
        )}
        {kind === "multi_buy" && (
          <Field label="Items needed" error={countError}>
            {(p) => <Input {...p} inputMode="numeric" value={minItems} onChange={(e) => setMinItems(e.target.value)} />}
          </Field>
        )}
        <Field label="Applies to">
          {(p) => (
            <Select {...p} value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">All products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <Button onClick={onDone}>Cancel</Button>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={async () => {
            await saveOffer({ ...draft, id: offer?.id });
            onDone();
          }}
        >
          Save offer
        </Button>
      </div>
    </Section>
  );
}
