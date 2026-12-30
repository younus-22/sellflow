import type { Product, Variant } from "./types";

export interface ScanGuess {
  description: string;
  searchTerms: string;
  color: string;
  kind: string;
}

export interface InventoryHit {
  sku: string;
  productId: string;
  name: string;
  color: string;
  size: string;
  price: number;
  stock: Variant["stock"];
  reason: string;
}

const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "this",
  "that",
  "shoe",
  "shoes",
  "heel",
  "heels",
  "high",
  "pair",
  "photo",
  "image",
  "a",
  "an",
  "of",
  "in",
  "on",
]);

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP.has(word));
}

export function knownSkus(skus: string[], variants: Variant[]): string[] {
  const active = new Set(variants.filter((variant) => variant.active).map((variant) => variant.sku));
  return [...new Set(skus.filter((sku) => active.has(sku)))];
}

/** Match a photo description against this shop's own products. */
export function matchInventory(guess: ScanGuess, products: Product[], variants: Variant[]): InventoryHit[] {
  const query = [...new Set(words([guess.description, guess.searchTerms, guess.color, guess.kind].join(" ")))];
  if (query.length === 0) return [];
  const colours = new Set(variants.map((variant) => variant.color.toLowerCase()));

  const hits: { hit: InventoryHit; score: number }[] = [];
  for (const variant of variants) {
    if (!variant.active) continue;
    const product = products.find((item) => item.id === variant.productId);
    if (!product) continue;
    const haystack = words([product.code, product.name, product.description, variant.sku, variant.color, variant.size].join(" "));
    const shared = query.filter((word) => haystack.includes(word));
    const specific = shared.filter((word) => !colours.has(word) && word !== variant.size.toLowerCase());
    let score = specific.length * 2 + (shared.length - specific.length);
    if (guess.color && variant.color.toLowerCase() === guess.color.toLowerCase() && specific.length > 0) score += 2;
    if (query.includes(product.code.toLowerCase()) || query.includes(variant.sku.toLowerCase())) score += 4;
    if (specific.length === 0 && score < 4) continue;
    hits.push({
      score,
      hit: {
        sku: variant.sku,
        productId: product.id,
        name: product.name,
        color: variant.color,
        size: variant.size,
        price: variant.price,
        stock: variant.stock,
        reason: shared.length ? `Matched on ${shared.slice(0, 4).join(", ")}` : "Matched on colour",
      },
    });
  }

  hits.sort((a, b) => b.score - a.score || a.hit.sku.localeCompare(b.hit.sku));
  const best = hits[0]?.score ?? 0;
  return hits.filter((item) => item.score >= best - 1).slice(0, 4).map((item) => item.hit);
}

export function parseScanGuess(value: unknown): ScanGuess | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const description = text(row.description);
  const searchTerms = text(row.searchTerms) || description;
  if (!description && !searchTerms) return null;
  return {
    description: description || searchTerms,
    searchTerms,
    color: text(row.color),
    kind: text(row.kind),
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

const IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/;

export function readImageDataUrl(value: unknown): { mime: string; base64: string } | null {
  if (typeof value !== "string") return null;
  const match = IMAGE.exec(value);
  if (!match) return null;
  const bytes = Math.floor((match[2].length * 3) / 4);
  if (bytes < 32 || bytes > 1_500_000) return null;
  return { mime: match[1], base64: match[2] };
}
