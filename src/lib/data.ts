"use client";

// The only file that reads or changes data. It holds the sample data in memory,
// so changes disappear on reload. Later, each function here calls the server instead.

import { useSyncExternalStore } from "react";
import { sampleConversations } from "@/data/conversations";
import { sampleAds, sampleComments, sampleFollowUps, sampleHistory, sampleOffers, samplePosts, sampleRules, sampleStockWaits } from "@/data/growth";
import { sampleOrders } from "@/data/orders";
import { products, variants } from "@/data/products";
import { shop } from "@/data/shop";
import type { InventoryRow } from "./csv";
import { deliveryFor, variantName } from "./orders";
import { FOLLOW_UP, bookingBlock, trackingIdFor } from "./sales";
import type {
  CommentRule,
  Conversation,
  Courier,
  FollowUp,
  FollowUpReason,
  Message,
  MsgKind,
  Offer,
  Order,
  Post,
  Role,
  ShipmentStage,
  Shop,
  Variant,
  Workspace,
} from "./types";

interface State {
  status: "loading" | "ready" | "error";
  now: number;
  role: Role;
  toast: { id: number; text: string } | null;
  data: Workspace;
}

const EMPTY: Workspace = {
  shop,
  products: [],
  variants: [],
  conversations: [],
  orders: [],
  history: [],
  offers: [],
  followUps: [],
  stockWaits: [],
  posts: [],
  comments: [],
  commentRules: [],
  ads: [],
};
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
      history: sampleHistory,
      offers: sampleOffers,
      followUps: sampleFollowUps(now),
      stockWaits: sampleStockWaits,
      posts: samplePosts(now),
      comments: sampleComments(now),
      commentRules: sampleRules,
      ads: sampleAds,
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
      if (!variant) return item;
      const discount = item.discount && Math.min(item.discount, variant.price - 1);
      return { ...item, unitPrice: variant.price, stockAtSummary: variant.stock, ...(discount && { discount }) };
    }),
  });
}

export async function reviewOrder(id: string, status: "confirmed" | "rejected", rejectReason: string | null = null) {
  await wait();
  const order = state.data.orders.find((o) => o.id === id);
  if (order?.status !== "pending_review") return; // confirming twice has no effect
  patchOrder(id, { status, rejectReason, reviewedBy: actor(), reviewedAt: new Date().toISOString() });
  notify(status === "confirmed" ? `Order #${order.orderNo} is a sale` : `Order #${order.orderNo} rejected`);
}

// Delivery -----------------------------------------------------------------

export async function bookShipments(ids: string[], courier: Courier) {
  await wait(500);
  const at = new Date().toISOString();
  let booked = 0;
  const orders = state.data.orders.map((order) => {
    if (!ids.includes(order.id) || bookingBlock(order)) return order;
    booked += 1;
    return { ...order, shipment: { courier, trackingId: trackingIdFor(courier, order.orderNo), stage: "booked" as const, events: [{ stage: "booked" as const, at }] } };
  });
  setData({ orders });
  if (booked) notify(`${booked === 1 ? "1 parcel" : `${booked} parcels`} booked with ${courier}`);
}

/** Stands in for an update from the courier. */
export async function moveShipment(id: string, stage: ShipmentStage) {
  await wait();
  const order = state.data.orders.find((o) => o.id === id);
  const shipment = order?.shipment;
  if (!order || !shipment || shipment.stage === "delivered" || shipment.stage === "returned") return;
  const now = Date.now();
  patchOrder(id, { shipment: { ...shipment, stage, events: [...shipment.events, { stage, at: new Date(now).toISOString() }] } });
  const who = { customerName: order.customerName, phone: order.phone, conversationId: order.conversationId };
  if (stage === "returned") addFollowUp("returned", who, `${shipment.courier} returned order #${order.orderNo}. Ask why, and whether to send it again.`);
  if (stage === "delivered") addFollowUp("review", who, `Received order #${order.orderNo}.`);
}

// Follow-ups ---------------------------------------------------------------

function addFollowUp(reason: FollowUpReason, who: Pick<FollowUp, "customerName" | "phone" | "conversationId">, detail: string) {
  const now = Date.now();
  const dueAt = new Date(now + FOLLOW_UP[reason].delay).toISOString();
  set({ now });
  setData({ followUps: [...state.data.followUps, { ...who, id: newId(), reason, detail, note: "", dueAt, outcome: null }] });
}

export function updateFollowUp(id: string, patch: Partial<FollowUp>) {
  setData({ followUps: state.data.followUps.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
}

// Offers -------------------------------------------------------------------

export async function saveOffer(offer: Omit<Offer, "id"> & { id?: string }) {
  await wait();
  const { offers } = state.data;
  setData({ offers: offer.id ? offers.map((o) => (o.id === offer.id ? { ...offer, id: o.id } : o)) : [{ ...offer, id: newId() }, ...offers] });
  notify("Offer saved");
}

export function toggleOffer(id: string, active: boolean) {
  setData({ offers: state.data.offers.map((o) => (o.id === id ? { ...o, active } : o)) });
}

export function deleteOffer(id: string) {
  setData({ offers: state.data.offers.filter((o) => o.id !== id) });
  notify("Offer deleted");
}

// Marketing ----------------------------------------------------------------

export async function replyToComment(id: string, body: string) {
  await wait(400);
  setData({ comments: state.data.comments.map((c) => (c.id === id ? { ...c, reply: { body, by: actor() } } : c)) });
  notify("Reply posted");
}

export async function addCommentRule(rule: Omit<CommentRule, "id">) {
  await wait();
  setData({ commentRules: [...state.data.commentRules, { ...rule, id: newId() }] });
  notify("Rule added");
}

export function deleteCommentRule(id: string) {
  setData({ commentRules: state.data.commentRules.filter((r) => r.id !== id) });
  notify("Rule deleted");
}

export async function addPost(post: Omit<Post, "id" | "stats">) {
  await wait(400);
  setData({ posts: [{ ...post, id: newId(), stats: { comments: 0, chats: 0, orders: 0, sales: 0 } }, ...state.data.posts] });
  notify(post.status === "scheduled" ? "Post scheduled" : "Post published");
}

export function deletePost(id: string) {
  setData({ posts: state.data.posts.filter((p) => p.id !== id) });
  notify("Scheduled post cancelled");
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

/** Adds a message without taking the chat away from the AI. */
export async function appendMessage(convoId: string, body: string, kind: MsgKind) {
  await wait(400);
  const message: Message = { id: newId(), author: "moderator", status: "sent", kind, body, attachments: [], error: null, sentAt: new Date().toISOString() };
  patchConvo(convoId, (c) => ({
    messages: [...c.messages.filter((m) => m.status !== "draft"), message, ...c.messages.filter((m) => m.status === "draft")],
  }));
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
  const { orders, followUps, stockWaits, history } = state.data;
  const linked = <T extends { conversationId: string | null; phone: string | null }>(list: T[]) => list.filter((x) => x.conversationId === convoId);
  const phones = new Set([...linked(orders), ...linked(followUps), ...linked(stockWaits)].map((x) => x.phone).filter(Boolean));
  const keep = (x: { conversationId: string | null; phone: string | null }) => x.conversationId !== convoId && !(x.phone && phones.has(x.phone));
  setData({
    conversations: state.data.conversations.filter((c) => c.id !== convoId),
    orders: orders.filter((o) => o.conversationId !== convoId),
    followUps: followUps.filter(keep),
    stockWaits: stockWaits.filter(keep),
    history: history.filter((h) => !phones.has(h.phone)),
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
  const told = replaceVariants(state.data.variants.map((v) => (v.id === id ? { ...v, ...patch, checkedAt } : v)));
  notify(told ? `Product saved. ${told} follow-up added for a customer who was waiting.` : "Product saved");
}

export async function setMinPrice(productId: string, minPrice: number | null) {
  await wait();
  setData({ products: state.data.products.map((p) => (p.id === productId ? { ...p, minPrice } : p)) });
  notify(minPrice ? "Bargaining saved" : "Bargaining turned off");
}

/** Saves new variants and queues a follow-up for anyone waiting on one that is back. */
function replaceVariants(next: Variant[]) {
  setData({ variants: next });
  const ready = (id: string) => next.find((v) => v.id === id && v.active && v.stock === "in_stock");
  const { stockWaits } = state.data;
  const done = stockWaits.filter((w) => ready(w.variantId));
  setData({ stockWaits: stockWaits.filter((w) => !ready(w.variantId)) });
  for (const { variantId, ...who } of done) {
    addFollowUp("back_in_stock", who, `${variantName(ready(variantId)!, state.data.products)} is back in stock.`);
  }
  return done.length;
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
      minPrice: existing?.minPrice ?? null,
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
  setData({ products: [...nextProducts.values()] });
  replaceVariants([...nextVariants.values()]);
  notify(`Import finished: ${rows.length} ${rows.length === 1 ? "row" : "rows"}`);
}

// Settings -----------------------------------------------------------------

export function toggleFollowUpReason(reason: FollowUpReason, on: boolean) {
  const off = state.data.shop.followUpReasonsOff.filter((r) => r !== reason);
  setData({ shop: { ...state.data.shop, followUpReasonsOff: on ? off : [...off, reason] } });
}

export async function saveShop(patch: Partial<Shop>) {
  await wait();
  setData({ shop: { ...state.data.shop, ...patch } });
  notify("Settings saved");
}
