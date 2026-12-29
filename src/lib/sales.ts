// Rules for couriers, customer risk, bargaining, offers, advances, follow-ups and comments.
import { deliveryFor, itemsTotal, money, orderTotal, paidPrice, toLatinDigits } from "./orders";
import { REPLY_WINDOW } from "./time";
import type {
  AdCampaign,
  AdvanceRule,
  Channel,
  CommentRule,
  Conversation,
  Courier,
  CustomerHistory,
  FollowUp,
  FollowUpReason,
  Offer,
  OfferKind,
  Order,
  Product,
  ShipmentStage,
  Shop,
  Variant,
  Workspace,
} from "./types";

const HOUR = 60 * 60 * 1000;

/** A whole number above zero, or null. */
export const wholeNumber = (text: string) => (/^[1-9]\d{0,7}$/.test(text.trim()) ? Number(text.trim()) : null);

export const CHANNEL_LABEL: Record<Channel, string> = { messenger: "Messenger", whatsapp: "WhatsApp", instagram: "Instagram" };

// Couriers -----------------------------------------------------------------

export const COURIERS: Courier[] = ["Steadfast", "Pathao", "RedX", "Carrybee", "Paperfly"];
export const STAGE_LABEL: Record<ShipmentStage, string> = {
  booked: "Booked",
  picked_up: "Picked up",
  on_the_way: "On the way",
  delivered: "Delivered",
  returned: "Returned",
};
const TRACKING_PREFIX: Record<Courier, string> = { Steadfast: "SF", Pathao: "PT", RedX: "RX", Carrybee: "CB", Paperfly: "PF" };
export const trackingIdFor = (courier: Courier, orderNo: number) => `${TRACKING_PREFIX[courier]}-${48210 + orderNo}`;

export function nextStage(stage: ShipmentStage): ShipmentStage | null {
  if (stage === "booked") return "picked_up";
  if (stage === "picked_up") return "on_the_way";
  if (stage === "on_the_way") return "delivered";
  return null;
}

export const advanceOpen = (order: Order) => Boolean(order.advance && order.advance.status !== "received");

/** Why a confirmed order cannot go to a courier yet, or null when it can. */
export function bookingBlock(order: Order): string | null {
  if (order.status !== "confirmed") return "Confirm the order first.";
  if (order.shipment) return "This order is already booked.";
  if (advanceOpen(order)) return "The advance is not received yet.";
  return null;
}

// Customer risk ------------------------------------------------------------

export type Risk = "new" | "reliable" | "mixed" | "risky";
export const RISK_LABEL: Record<Risk, string> = {
  new: "New customer",
  reliable: "Reliable",
  mixed: "Call first",
  risky: "Often returns",
};

export function riskOf({ delivered, returned }: Pick<CustomerHistory, "delivered" | "returned">): Risk {
  const finished = delivered + returned;
  if (finished < 3) return "new";
  const rate = delivered / finished;
  return rate >= 0.8 ? "reliable" : rate >= 0.5 ? "mixed" : "risky";
}

export interface Customer extends CustomerHistory {
  risk: Risk;
  orders: Order[];
}

/** One record per phone number, combining older history with the orders here. */
export function customersOf(data: Pick<Workspace, "history" | "orders">): Customer[] {
  const map = new Map<string, Omit<Customer, "risk">>();
  for (const past of data.history) map.set(past.phone, { ...past, orders: [] });
  const newestFirst = [...data.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const order of newestFirst) {
    const record = map.get(order.phone) ?? { phone: order.phone, name: order.customerName, delivered: 0, returned: 0, spent: 0, orders: [] };
    record.orders.push(order);
    if (order.shipment?.stage === "delivered") {
      record.delivered += 1;
      record.spent += orderTotal(order);
    }
    if (order.shipment?.stage === "returned") record.returned += 1;
    map.set(order.phone, record);
  }
  return [...map.values()].map((record) => ({ ...record, risk: riskOf(record) }));
}

export const customerFor = (data: Pick<Workspace, "history" | "orders">, phone: string) =>
  customersOf(data).find((customer) => customer.phone === phone);

// Bargaining ---------------------------------------------------------------

/** The first price to offer back. Never below `minPrice` and never above `price`. */
export function counterOffer(price: number, minPrice: number, asked: number): number {
  const floor = Math.min(minPrice, price);
  // Start a quarter of the way back up from the floor, keeping the real limit private.
  const opening = Math.max(floor, Math.ceil((floor + (price - floor) / 4) / 10) * 10);
  return Math.min(price, Math.max(opening, asked));
}

export function minPriceOf(variant: Variant | undefined, products: Product[]) {
  return products.find((p) => p.id === variant?.productId)?.minPrice ?? null;
}

/** Reads "N-104 2200 te debe?" and matches the first known product code. */
export function readBargain(question: string, products: Product[]) {
  const text = toLatinDigits(question).toLowerCase();
  for (const product of products) {
    const code = product.code.toLowerCase();
    if (!text.includes(code)) continue;
    const asked = wholeNumber(text.replace(code, " ").replace(/(\d),(\d{3})/g, "$1$2").match(/\d{3,7}/)?.[0] ?? "");
    return asked ? { product, asked } : null;
  }
  return null;
}

// Offers -------------------------------------------------------------------

export const OFFER_LABEL: Record<OfferKind, string> = {
  percent: "Percent off",
  flat: "Taka off",
  multi_buy: "Taka off for buying more",
  free_delivery: "Free delivery",
};

export function describeOffer(offer: Offer, products: Product[]): string {
  const scope = offer.productId ? (products.find((p) => p.id === offer.productId)?.name ?? "a removed product") : "all products";
  if (offer.kind === "percent") return `${offer.value}% off ${scope}`;
  if (offer.kind === "flat") return `${money(offer.value)} off ${scope}`;
  if (offer.kind === "multi_buy") return `${money(offer.value)} off ${offer.minItems} or more items, ${scope}`;
  return offer.productId ? `Free delivery with ${scope}` : "Free delivery on all orders";
}

/** Taka this offer takes off the order. Zero means it does not apply. */
export function offerDiscount(offer: Offer, order: Pick<Order, "items" | "delivery">, variants: Variant[]): number {
  const items = order.items.filter((i) => !offer.productId || variants.find((v) => v.id === i.variantId)?.productId === offer.productId);
  if (!items.length) return 0;
  const base = items.reduce((sum, item) => sum + paidPrice(item) * item.quantity, 0);
  if (offer.kind === "free_delivery") return order.delivery;
  if (offer.kind === "percent") return Math.round((base * Math.min(offer.value, 100)) / 100);
  if (offer.kind === "multi_buy" && items.reduce((sum, item) => sum + item.quantity, 0) < offer.minItems) return 0;
  return Math.min(offer.value, base);
}

// Advances -----------------------------------------------------------------

export const advanceRuleFor = (shop: Shop, insideDhaka: boolean): AdvanceRule =>
  insideDhaka ? shop.advanceInsideDhaka : shop.advanceOutsideDhaka;

/** The advance this order needs under the shop's rules. */
export function advanceFor(shop: Shop, order: Pick<Order, "items" | "delivery" | "offer" | "insideDhaka">): number {
  const rule = advanceRuleFor(shop, order.insideDhaka);
  if (rule.kind === "none" || !itemsTotal(order.items)) return 0;
  const wanted = rule.kind === "delivery" ? deliveryFor(shop, order.insideDhaka) : rule.amount;
  return Math.min(wanted, orderTotal(order));
}

export function advanceMessage(shop: Shop, order: Order, amount: number): string {
  return `Apnar order #${order.orderNo} er jonno ${money(amount)} advance pathan, ${shop.advanceWallet}: ${shop.advanceNumber}. Pathiye transaction ID ta ekhane din.`;
}

// Follow-ups ---------------------------------------------------------------

export const FOLLOW_UP: Record<FollowUpReason, { label: string; delay: number; message: string }> = {
  back_in_stock: { label: "Back in stock", delay: 0, message: "{name}, apni je jutata cheyechilen seta abar stock e eseche. Order korben?" },
  commented: { label: "Commented on a post", delay: HOUR, message: "Assalamu alaikum {name}! Apnar comment dekhechi. Kon size ta lagbe?" },
  asked_price: { label: "Quiet after hearing the price", delay: 2 * HOUR, message: "{name}, juta ta ki apnar jonno rekhe dibo? Kono proshno thakle bolun." },
  gave_number: { label: "Gave a number, no order", delay: 2 * HOUR, message: "{name}, apnar order ta ki complete kore dibo? Sudhu address ta lagbe." },
  cancelled: { label: "Order cancelled", delay: 24 * HOUR, message: "{name}, apnar order ta cancel hoyechilo. Onno kono size ba design dekhte chan?" },
  returned: { label: "Parcel came back", delay: HOUR, message: "{name}, apnar parcel ta ferot eseche. Kono osubidha hoyechilo ki? Abar pathabo?" },
  review: { label: "Ask how it went", delay: 48 * HOUR, message: "{name}, notun juta kemon lagche? Size thik hoyeche to?" },
  repeat: { label: "Time to buy again", delay: 30 * 24 * HOUR, message: "Assalamu alaikum {name}! Amader notun collection eseche. Chobi pathabo?" },
};

export const followUpMessage = (followUp: FollowUp) => FOLLOW_UP[followUp.reason].message.replace("{name}", followUp.customerName.split(" ")[0]);

export const dueFollowUps = (data: Pick<Workspace, "followUps" | "shop">, now: number) =>
  data.followUps
    .filter((f) => !f.outcome && !data.shop.followUpReasonsOff.includes(f.reason) && new Date(f.dueAt).getTime() <= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

export type Reach = "chat" | "template" | "call" | "none";

/** How the team can reach this person now. All three apps limit free replies to 24 hours. */
export function reachFor(convo: Conversation | undefined, phone: string | null, now: number): Reach {
  if (convo && now - new Date(convo.lastCustomerMessageAt).getTime() < REPLY_WINDOW) return "chat";
  if (convo?.channel === "whatsapp") return "template";
  return phone ? "call" : "none";
}

// Comments and ads ---------------------------------------------------------

export function matchComment(body: string, rules: CommentRule[]): CommentRule | undefined {
  const clean = (text: string) => text.toLowerCase().replace(/[?!.,।]+/g, " ").replace(/\s+/g, " ").trim();
  const text = clean(body);
  return rules.find((rule) =>
    rule.keywords.some((word) => {
      const key = clean(word);
      return key && (rule.match === "exact" ? text === key : ` ${text} `.includes(` ${key} `));
    }),
  );
}

export const parseKeywords = (text: string) => [...new Set(text.split(",").map((word) => word.trim()).filter(Boolean))];

export function adResult(ad: Pick<AdCampaign, "spend" | "orders" | "sales">) {
  return {
    perTaka: ad.spend ? ad.sales / ad.spend : 0,
    perOrder: ad.orders ? Math.round(ad.spend / ad.orders) : null,
  };
}
