"use client";

// The only file that reads or changes data. It holds the sample data in memory,
// so changes disappear on reload. Later, each function here calls the server instead.

import { useSyncExternalStore } from "react";
import { sampleConversations } from "@/data/conversations";
import { sampleOrders } from "@/data/orders";
import { products, variants } from "@/data/products";
import { shop } from "@/data/shop";
import type { InventoryRow } from "./csv";
import { deliveryFor } from "./orders";
import type { Conversation, Message, MsgKind, Order, Role, Shop, Variant, Workspace } from "./types";

interface State {
  status: "loading" | "ready" | "error";
  now: number;
  role: Role;
  toast: { id: number; text: string } | null;
  data: Workspace;
}

const EMPTY: Workspace = { shop, products: [], variants: [], conversations: [], orders: [] };
const INITIAL: State = { status: "loading", now: 0, role: "owner", toast: null, data: EMPTY };

let state = INITIAL;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}
const setData = (patch: Partial<Workspace>) => set({ data: { ...state.data, ...patch } });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useData(): State {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const newId = () => crypto.randomUUID();
const actor = () => (state.role === "owner" ? "Owner" : "Moderator");

let toastTimer: ReturnType<typeof setTimeout>;
export function notify(text: string) {
  clearTimeout(toastTimer);
  set({ toast: { id: Date.now(), text } });
  toastTimer = setTimeout(() => set({ toast: null }), 4000);
}

// Loading ------------------------------------------------------------------

let started = false;

/** Add ?preview=loading, empty, error or banners to any address to see that state. */
export async function load() {
  if (started) return;
  started = true;
  const preview = new URLSearchParams(window.location.search).get("preview");
  const role = sessionStorage.getItem("preview-role") === "moderator" ? "moderator" : "owner";
  set({ role });
  if (preview === "loading") return;
  await wait(400);
  if (preview === "error") return set({ status: "error" });
  fill(preview);
}

function fill(preview: string | null) {
  const now = Date.now();
  if (preview === "empty") return set({ status: "ready", now, data: EMPTY });
  set({
    status: "ready",
    now,
    data: {
      shop: preview === "banners" ? { ...shop, pageStatus: "reconnect", repliesUsed: 2075 } : shop,
      products,
      variants: variants(now),
      conversations: sampleConversations(now),
      orders: sampleOrders(now),
    },
  });
}

export async function retryLoad() {
  set({ status: "loading" });
  await wait(400);
  fill(null);
}

/** Runs every 5 seconds while the tab is visible. With sample data only the clock moves. */
export function refresh() {
  if (state.status === "ready") set({ now: Date.now() });
}

export function signIn(role: Role) {
  sessionStorage.setItem("preview-role", role);
  set({ role });
}

// Orders -------------------------------------------------------------------

function patchOrder(id: string, patch: Partial<Order>) {
  setData({ orders: state.data.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) });
}

export async function updateOrder(id: string, patch: Partial<Order>) {
  await wait();
  patchOrder(id, patch);
}

export async function acceptOrderChanges(id: string) {
  await wait();
  const order = state.data.orders.find((o) => o.id === id);
  if (!order) return;
  patchOrder(id, {
    delivery: deliveryFor(state.data.shop, order.insideDhaka),
    items: order.items.map((item) => {
      const variant = state.data.variants.find((v) => v.id === item.variantId);
      return variant ? { ...item, unitPrice: variant.price, stockAtSummary: variant.stock } : item;
    }),
  });
}

export async function reviewOrder(id: string, status: "confirmed" | "rejected", rejectReason: string | null = null) {
  await wait();
  const order = state.data.orders.find((o) => o.id === id);
  if (order?.status !== "pending_review") return; // confirming twice has no effect
  patchOrder(id, { status, rejectReason, reviewedBy: actor(), reviewedAt: new Date().toISOString() });
  notify(`Order #${order.orderNo} ${status}`);
}

// Conversations ------------------------------------------------------------

function patchConvo(id: string, change: (convo: Conversation) => Partial<Conversation>) {
  setData({
    conversations: state.data.conversations.map((c) => (c.id === id ? { ...c, ...change(c) } : c)),
  });
}

function patchMessage(convoId: string, messageId: string, patch: Partial<Message>) {
  patchConvo(convoId, (c) => ({
    messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
  }));
}

export async function sendMessage(convoId: string, body: string, kind: MsgKind = "text") {
  const id = newId();
  const now = Date.now();
  patchConvo(convoId, (c) => ({
    state: "human",
    handoverReason: null,
    aiPausedUntil: new Date(now + 30 * 60_000).toISOString(),
    messages: [
      ...c.messages.filter((m) => m.status !== "draft"),
      { id, author: "moderator", status: "sending", kind, body, attachments: [], error: null, sentAt: new Date(now).toISOString() },
    ],
  }));
  await wait(600);
  patchMessage(convoId, id, { status: "sent" });
}

export async function sendDraft(convoId: string, draftId: string, body: string) {
  const draft = state.data.conversations.find((c) => c.id === convoId)?.messages.find((m) => m.id === draftId);
  patchMessage(convoId, draftId, { body, status: "sending", sentAt: new Date().toISOString() });
  await wait(600);
  patchMessage(convoId, draftId, { status: "sent" });
  if (draft?.kind === "order_summary") {
    const order = state.data.orders.find((o) => o.conversationId === convoId && o.status === "collecting");
    if (order) patchOrder(order.id, { status: "awaiting_customer" });
  }
}

export function discardDraft(convoId: string, draftId: string) {
  patchConvo(convoId, (c) => ({ messages: c.messages.filter((m) => m.id !== draftId) }));
  notify("Draft discarded");
}

export async function retryMessage(convoId: string, messageId: string) {
  patchMessage(convoId, messageId, { status: "sending", error: null });
  await wait(600);
  patchMessage(convoId, messageId, { status: "sent", sentAt: new Date().toISOString() });
}

export function takeOver(convoId: string) {
  patchConvo(convoId, () => ({ state: "human", handoverReason: null, aiPausedUntil: null }));
  notify("You are replying now. The AI is paused for this chat.");
}

export function resumeAi(convoId: string) {
  patchConvo(convoId, () => ({ state: "ai", handoverReason: null, aiPausedUntil: null }));
  notify("The AI can answer this chat again.");
}

export async function deleteCustomer(convoId: string) {
  await wait();
  setData({
    conversations: state.data.conversations.filter((c) => c.id !== convoId),
    orders: state.data.orders.filter((o) => o.conversationId !== convoId),
  });
  notify("Customer data deleted");
}

// Products -----------------------------------------------------------------

export async function updateVariant(
  id: string,
  patch: Pick<Variant, "price" | "stock" | "quantity" | "preorderNote">,
) {
  await wait();
  const checkedAt = new Date().toISOString();
  setData({ variants: state.data.variants.map((v) => (v.id === id ? { ...v, ...patch, checkedAt } : v)) });
  notify("Product saved");
}

export async function importInventory(rows: InventoryRow[]) {
  await wait(500);
  const checkedAt = new Date().toISOString();
  const nextProducts = new Map(state.data.products.map((p) => [p.code, p]));
  for (const row of rows) {
    const existing = nextProducts.get(row.productCode);
    nextProducts.set(row.productCode, {
      id: existing?.id ?? newId(),
      code: row.productCode,
      name: row.productName,
      description: row.description,
      url: row.url,
    });
  }
  const nextVariants = new Map(state.data.variants.map((v) => [v.sku, { ...v, active: false }]));
  for (const row of rows) {
    nextVariants.set(row.sku, {
      id: nextVariants.get(row.sku)?.id ?? newId(),
      productId: nextProducts.get(row.productCode)!.id,
      sku: row.sku,
      color: row.color,
      size: row.size,
      price: row.price,
      stock: row.stock,
      quantity: row.quantity,
      preorderNote: row.preorderNote,
      checkedAt,
      active: true,
    });
  }
  setData({ products: [...nextProducts.values()], variants: [...nextVariants.values()] });
  notify(`Import finished: ${rows.length} ${rows.length === 1 ? "row" : "rows"}`);
}

// Settings -----------------------------------------------------------------

export async function saveShop(patch: Partial<Shop>) {
  await wait();
  setData({ shop: { ...state.data.shop, ...patch } });
  notify("Settings saved");
}
