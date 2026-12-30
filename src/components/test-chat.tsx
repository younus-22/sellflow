"use client";

import { Check, Copy, ImagePlus, ScanSearch, X } from "lucide-react";
import { useState } from "react";
import { sampleAnswers } from "@/data/test-answers";
import { notify } from "@/lib/data";
import { money, variantName } from "@/lib/orders";
import type { InventoryHit, ScanGuess } from "@/lib/scan";
import type { MarketResult } from "@/lib/marketplaces";
import type { Workspace } from "@/lib/types";
import { Badge, Button, DataGate, DetailSkeleton, Field, PageBody, StockBadge, Switch, Textarea, cn } from "./ui";

interface Turn {
  question: string;
  photo: string | null;
  real: boolean;
  reply: string;
  skus: string[];
  blockedReason?: string | null;
  note?: string | null;
  scan?: ScanGuess | null;
  inventory?: InventoryHit[];
  markets?: MarketResult[];
  error?: string;
}

function bargainSample(data: Workspace) {
  for (const product of data.products) {
    const variant = data.variants.find((v) => v.productId === product.id && v.active && v.stock !== "out_of_stock");
    if (variant && product.minPrice && product.minPrice < variant.price) {
      return `${product.code} ${Math.max(100, Math.floor((variant.price * 0.8) / 50) * 50)} taka te diben?`;
    }
  }
  return null;
}

async function preparePhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Use a JPG, PNG or WebP photo.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This photo could not be read.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.82, 0.7, 0.58, 0.46]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) continue;
    if (blob.size <= 140_000 || quality === 0.46) {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return `data:image/jpeg;base64,${btoa(binary)}`;
    }
  }
  throw new Error("This photo could not be prepared.");
}

export function TestChatPage() {
  return (
    <PageBody title="Test chat">
      <DataGate what="the test chat" skeleton={<DetailSkeleton />}>
        {(data) => <TestChat data={data} />}
      </DataGate>
    </PageBody>
  );
}

function TestChat({ data }: { data: Workspace }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [real, setReal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const bargain = bargainSample(data);

  async function ask(question: string, image = photo) {
    const message = question.trim();
    if ((!message && !image) || busy) return;
    setBusy(true);
    setText("");
    setPhoto(null);
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const response = await fetch(`${base}/api/test-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, image }),
      });
      const payload = (await response.json().catch(() => null)) as (Turn & { error?: string }) | null;
      if (!payload) throw new Error("The AI connection is not available on this copy of the site.");
      if (!response.ok) throw new Error(payload.error || "The AI could not answer.");
      setTurns((current) => [
        {
          question: message || "Photo of a product",
          photo: image,
          real,
          reply: payload.reply,
          skus: payload.skus ?? [],
          blockedReason: payload.blockedReason,
          note: payload.note,
          scan: payload.scan,
          inventory: payload.inventory,
          markets: payload.markets,
        },
        ...current,
      ]);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "The AI could not answer.";
      setTurns((current) => [
        {
          question: message || "Photo of a product",
          photo: image,
          real,
          reply: reason,
          skus: [],
          error: reason,
        },
        ...current,
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setPhoto(await preparePhoto(file));
    } catch (error) {
      notify(error instanceof Error ? error.message : "This photo could not be read.");
    }
  }

  return (
    <>
      <p className="max-w-[65ch] text-muted">
        Ask a customer question, or attach a photo to scan the product. The answer uses this shop&apos;s prices and stock, then looks for similar items on Taobao and 1688.
      </p>

      <form
        className="rounded-2xl bg-surface shadow-card p-4 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(text);
        }}
      >
        <Field label="Customer's message">
          {(props) => <Textarea {...props} rows={2} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-edge bg-surface px-4 font-semibold hover:bg-raised")}>
            <ImagePlus className="size-4" aria-hidden />
            Attach photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => {
                void onPhoto(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {photo && (
            <div className="flex items-center gap-2">
              {/* Preview of the photo the shop owner just attached. */}
              <img src={photo} alt="Attached product photo" className="size-14 rounded-lg object-cover" />
              <Button aria-label="Remove photo" onClick={() => setPhoto(null)}>
                <X className="size-4" aria-hidden />
              </Button>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Switch label="Real customer" checked={real} onChange={setReal} />
          <Button type="submit" variant="primary" disabled={busy || (!text.trim() && !photo)}>
            {busy ? "Answering" : photo ? "Scan and answer" : "Get answer"}
          </Button>
        </div>
        {real && (
          <p className="mt-2 text-sm text-muted">
            Copy the answer back to the chat yourself. Orders from these chats still go to To review after a person checks them.
          </p>
        )}
      </form>

      {turns.length === 0 && (
        <div>
          <h2 className="mb-2 font-semibold">Try a question</h2>
          <div className="flex flex-wrap gap-2">
            {bargain && (
              <Button className="h-auto py-2 text-left font-medium whitespace-normal!" onClick={() => void ask(bargain, null)}>
                Bargain: {bargain}
              </Button>
            )}
            {sampleAnswers.map((sample) => (
              <Button key={sample.question} className="h-auto py-2 text-left font-medium whitespace-normal!" onClick={() => void ask(sample.question, null)}>
                {sample.question}
              </Button>
            ))}
          </div>
        </div>
      )}

      <ol className="flex flex-col gap-4" aria-live="polite">
        {turns.map((turn, index) => (
          <Answer key={turns.length - index} turn={turn} data={data} />
        ))}
      </ol>
    </>
  );
}

function Answer({ turn, data }: { turn: Turn; data: Workspace }) {
  const [copied, setCopied] = useState(false);
  const used = data.variants.filter((v) => turn.skus.includes(v.sku));
  const stockRows = turn.inventory?.length
    ? turn.inventory.map((hit) => ({
        sku: hit.sku,
        label: `${hit.name}, ${hit.color}, ${hit.size}`,
        price: hit.price,
        stock: hit.stock,
        reason: hit.reason,
      }))
    : used.map((variant) => ({
        sku: variant.sku,
        label: variantName(variant, data.products),
        price: variant.price,
        stock: variant.stock,
        reason: "",
      }));

  async function copy() {
    try {
      await navigator.clipboard.writeText(turn.reply);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify("Could not copy. Select the text and copy it yourself.");
    }
  }

  return (
    <li className="overflow-hidden rounded-2xl bg-surface shadow-card">
      <div className="grid md:grid-cols-[1fr_17rem]">
        <div className="flex flex-col gap-3 p-4 lg:p-6">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm text-muted">
              Customer {turn.real && <Badge tone="brand">Real customer</Badge>}
            </p>
            {turn.photo && <img src={turn.photo} alt="" className="mb-2 max-h-48 rounded-xl object-cover" />}
            <p className="wrap-anywhere">{turn.question}</p>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted">{turn.error ? "Could not answer" : "AI answer"}</p>
            <p className="leading-relaxed font-medium">{turn.reply}</p>
          </div>
          {turn.scan && (
            <div className="rounded-xl bg-raised p-3">
              <p className="flex items-center gap-2 font-semibold">
                <ScanSearch className="size-4" aria-hidden />
                Product scan
              </p>
              <p className="mt-1">{turn.scan.description}</p>
            </div>
          )}
          {!turn.error && (
            <Button className="self-start" onClick={copy}>
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? "Copied" : "Copy answer"}
            </Button>
          )}
        </div>
        <div className={cn("border-t border-line p-4 md:border-t-0 md:border-l lg:p-6", turn.blockedReason && "bg-bad-tint/40")}>
          <h3 className="mb-2 font-semibold">{turn.blockedReason && !stockRows.length ? "Answer blocked" : turn.blockedReason ? "Handed to your team" : "Shop inventory"}</h3>
          {turn.blockedReason && <p className="text-[0.9375rem]">{turn.blockedReason}</p>}
          {!turn.blockedReason && stockRows.length === 0 && <p className="text-[0.9375rem] text-muted">No matching product in this shop.</p>}
          {stockRows.map((item) => (
            <div key={item.sku} className="mt-3 first:mt-0">
              <p className="font-medium">{item.label}</p>
              <p className="mt-1 flex items-center gap-2 tabular-nums">
                {money(item.price)} <StockBadge stock={item.stock} />
              </p>
              {item.reason && <p className="mt-1 text-sm text-muted">{item.reason}</p>}
            </div>
          ))}
          {turn.note && <p className="mt-3 text-[0.9375rem] text-muted">{turn.note}</p>}
        </div>
      </div>
      {turn.markets && turn.markets.length > 0 && (
        <div className="grid gap-4 border-t border-line p-4 md:grid-cols-2 lg:p-6">
          {turn.markets.map((market) => (
            <MarketBlock key={market.site} market={market} />
          ))}
        </div>
      )}
    </li>
  );
}

function MarketBlock({ market }: { market: MarketResult }) {
  const name = market.site === "taobao" ? "Taobao" : "1688";
  return (
    <div>
      <h3 className="font-semibold">{name}</h3>
      <p className="mt-1 text-[0.9375rem] text-muted">{market.message}</p>
      {market.hits.map((hit) => (
        <div key={`${hit.title}-${hit.url}`} className="mt-2 flex gap-2">
          {hit.image && <img src={hit.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />}
          <div className="min-w-0">
            <p className="text-[0.9375rem]">
              {hit.url ? (
                <a href={hit.url} target="_blank" rel="noreferrer" className="font-medium text-accent underline-offset-2 hover:underline">
                  {hit.title}
                </a>
              ) : (
                hit.title
              )}
            </p>
            {hit.price && <p className="mt-0.5 text-sm tabular-nums text-muted">{hit.price}</p>}
          </div>
        </div>
      ))}
      {market.searchUrl && market.status !== "ok" && (
        <a href={market.searchUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-accent underline-offset-2 hover:underline">
          Open a {name} search for this product
        </a>
      )}
    </div>
  );
}
