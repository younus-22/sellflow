"use client";

import { Handshake, Pencil, Search, Upload } from "lucide-react";
import { useState } from "react";
import { setMinPrice, updateVariant } from "@/lib/data";
import { STOCK_LABEL, money } from "@/lib/orders";
import { wholeNumber } from "@/lib/sales";
import { formatWhenInline } from "@/lib/time";
import type { Product, StockState, Variant, Workspace } from "@/lib/types";
import { ImportInventory } from "./import-inventory";
import { Button, DataGate, EmptyState, Field, Input, ListSkeleton, PageBody, Select, StockBadge, cn } from "./ui";

const FILTERS = [["all", "All"], ...Object.entries(STOCK_LABEL)] as [StockState | "all", string][];

export function ProductsPage() {
  const [importing, setImporting] = useState(false);
  return (
    <PageBody
      title={importing ? "Import products" : "Products"}
      action={
        !importing && (
          <Button variant="primary" onClick={() => setImporting(true)}>
            <Upload className="size-4" aria-hidden />
            Import CSV
          </Button>
        )
      }
    >
      <DataGate what="your products" skeleton={<ListSkeleton />}>
        {(data, now) =>
          importing ? (
            <ImportInventory variants={data.variants} onDone={() => setImporting(false)} />
          ) : (
            <ProductList data={data} now={now} />
          )
        }
      </DataGate>
    </PageBody>
  );
}

function ProductList({ data, now }: { data: Workspace; now: number }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StockState | "all">("all");
  const [editing, setEditing] = useState<string | null>(null);

  const words = query.trim().toLowerCase();
  const groups = data.products
    .map((product) => ({
      product,
      variants: data.variants.filter(
        (v) =>
          v.productId === product.id &&
          v.active &&
          (filter === "all" || v.stock === filter) &&
          (!words || [product.name, product.code, v.sku].some((text) => text.toLowerCase().includes(words))),
      ),
    }))
    .filter((group) => group.variants.length);

  if (!data.products.length) {
    return <EmptyState>No products yet. Import a CSV file so the assistant knows your prices and stock.</EmptyState>;
  }

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search by name, code or SKU"
            className="pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:px-0" role="group" aria-label="Filter by stock">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-4 font-medium transition duration-200 ease-out hover:-translate-y-0.5",
                filter === value ? "bg-ink text-surface" : "bg-surface text-muted shadow-card hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 && (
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
          No products match. Try a shorter name or another stock filter.
        </EmptyState>
      )}

      {groups.map(({ product, variants }) => (
        <section key={product.id} className="overflow-hidden rounded-2xl bg-surface shadow-card transition-shadow duration-300 hover:shadow-lift">
          <div className="px-4 pt-4 pb-2 lg:px-6 lg:pt-5">
            <BargainLimit product={product} variants={data.variants.filter((v) => v.productId === product.id && v.active)} />
          </div>
          <ul className="divide-y divide-line">
            {variants.map((variant) =>
              editing === variant.id ? (
                <li key={variant.id} className="bg-raised/50 p-4">
                  <EditVariant variant={variant} onDone={() => setEditing(null)} />
                </li>
              ) : (
                <li key={variant.id} className="group/item flex items-center gap-3 py-2 pr-2 pl-4 transition-colors hover:bg-raised lg:pr-4 lg:pl-6">
                  <div className="min-w-0 flex-1">
                    <p>
                      {[variant.color, variant.size].filter(Boolean).join(", ") || variant.sku}
                      <span className="ml-2 font-semibold tabular-nums">{money(variant.price)}</span>
                    </p>
                    <p className="text-sm text-muted">
                      {variant.preorderNote || `Checked ${formatWhenInline(variant.checkedAt, now)}`}
                      {data.stockWaits.some((w) => w.variantId === variant.id) && (
                        <span className="block text-accent">Waiting for stock: {data.stockWaits.filter((w) => w.variantId === variant.id).map((w) => w.customerName).join(", ")}</span>
                      )}
                    </p>
                  </div>
                  {variant.stock === "in_stock" && variant.quantity !== null && (
                    <span className="hidden text-sm text-muted tabular-nums sm:inline">{variant.quantity} left</span>
                  )}
                  <StockBadge stock={variant.stock} />
                  <button
                    type="button"
                    aria-label={`Edit ${product.name}, ${variant.color}, ${variant.size}`}
                    onClick={() => setEditing(variant.id)}
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-line hover:text-ink"
                  >
                    <Pencil className="size-4 transition duration-200 group-hover/item:-rotate-12 group-hover/item:text-primary-strong" aria-hidden />
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
    </>
  );
}

function BargainLimit({ product, variants }: { product: Product; variants: Variant[] }) {
  const [text, setText] = useState<string | null>(null);
  const price = Math.min(...variants.map((v) => v.price));
  const value = text === null ? null : wholeNumber(text);
  const error = !text?.trim() ? null : !value ? "Enter a whole number above 0." : value >= price ? `Enter less than the price, ${money(price)}.` : null;
  const valid = text !== null && !error;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-48 flex-1">
          <h2 className="font-semibold">
            {product.name} <span className="ml-1 text-sm font-normal text-muted">{product.code}</span>
          </h2>
          {product.description && <p className="text-[0.9375rem] text-muted">{product.description}</p>}
        </div>
        {text === null && (
          <Button
            variant={product.minPrice ? "ghost" : "secondary"}
            className={cn("text-[0.9375rem]", Boolean(product.minPrice) && "bg-primary-tint!")}
            onClick={() => setText(product.minPrice ? String(product.minPrice) : "")}
          >
            <Handshake className="size-4" aria-hidden />
            <span className="sr-only">{product.name}: </span>
            {product.minPrice ? `Bargains down to ${money(product.minPrice)}` : "Allow bargaining"}
          </Button>
        )}
      </div>
      {text !== null && (
        <div className="my-3 flex flex-col gap-3 rounded-xl bg-raised p-4">
          <Field
            label="Lowest price (৳)"
            error={error}
            hint="The AI never goes below this, and customers never see it. Leave empty to turn bargaining off."
          >
            {(p) => <Input {...p} autoFocus inputMode="numeric" className="sm:max-w-48" value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <div className="flex justify-end gap-3">
            <Button onClick={() => setText(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!valid}
              onClick={async () => {
                await setMinPrice(product.id, value);
                setText(null);
              }}
            >
              Save
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function EditVariant({ variant, onDone }: { variant: Variant; onDone: () => void }) {
  const [price, setPrice] = useState(String(variant.price));
  const [stock, setStock] = useState(variant.stock);
  const [quantity, setQuantity] = useState(variant.quantity === null ? "" : String(variant.quantity));
  const [preorderNote, setPreorderNote] = useState(variant.preorderNote);

  const badPrice = !/^[1-9]\d*$/.test(price);
  const badQuantity = quantity !== "" && !/^\d+$/.test(quantity);

  async function save() {
    await updateVariant(variant.id, {
      price: Number(price),
      stock,
      quantity: quantity === "" ? null : Number(quantity),
      preorderNote: preorderNote.trim(),
    });
    onDone();
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="font-medium">
        {variant.color}, {variant.size} <span className="ml-1 text-sm font-normal text-muted">{variant.sku}</span>
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Price (৳)" error={badPrice ? "Enter a whole number above 0." : null}>
          {(props) => <Input {...props} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />}
        </Field>
        <Field label="Quantity" error={badQuantity ? "Enter a whole number or leave it empty." : null}>
          {(props) => <Input {...props} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />}
        </Field>
        <Field label="Stock" className="col-span-2 sm:col-span-1">
          {(props) => (
            <Select {...props} value={stock} onChange={(e) => setStock(e.target.value as StockState)}>
              {Object.entries(STOCK_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {stock === "preorder" && (
        <Field label="Pre-order note" hint="Customers see this before they order.">
          {(props) => <Input {...props} value={preorderNote} onChange={(e) => setPreorderNote(e.target.value)} placeholder="18 to 22 working days" />}
        </Field>
      )}
      <div className="flex justify-end gap-3">
        <Button onClick={onDone}>Cancel</Button>
        <Button variant="primary" disabled={badPrice || badQuantity} onClick={save}>
          Save
        </Button>
      </div>
    </div>
  );
}
