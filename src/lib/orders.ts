import type { Order, OrderItem, Product, Shop, StockState, Variant } from "./types";

export const STOCK_LABEL: Record<StockState, string> = {
  in_stock: "In stock",
  preorder: "Pre-order",
  out_of_stock: "Out of stock",
};

export function money(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

/** Returns 01XXXXXXXXX, or null when the number is not a Bangladeshi mobile number. */
export function normalizePhone(input: string): string | null {
  const digits = toLatinDigits(input)
    .replace(/[\s\-().]/g, "")
    .replace(/^(\+?880)(?=1)/, "0")
    .replace(/^\+?880(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** What the customer pays for one unit. */
export function paidPrice(item: OrderItem): number {
  return item.unitPrice - (item.discount ?? 0);
}

export function itemsTotal(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + paidPrice(item) * item.quantity, 0);
}

export function orderTotal(order: Pick<Order, "items" | "delivery" | "offer">): number {
  return Math.max(0, itemsTotal(order.items) + order.delivery - (order.offer?.discount ?? 0));
}

export function deliveryFor(shop: Shop, insideDhaka: boolean): number {
  return insideDhaka ? shop.deliveryInsideDhaka : shop.deliveryOutsideDhaka;
}

export function variantName(variant: Variant, products: Product[]): string {
  const product = products.find((p) => p.id === variant.productId);
  return [product?.name ?? "Unknown product", variant.color, variant.size].filter(Boolean).join(", ");
}

export interface OrderChange {
  label: string;
  before: string;
  after: string;
}

/** Differences between what the customer was told and what is true now. */
export function orderChanges(order: Order, variants: Variant[], products: Product[], shop: Shop): OrderChange[] {
  const changes: OrderChange[] = [];
  for (const item of order.items) {
    const variant = variants.find((v) => v.id === item.variantId);
    if (!variant) continue;
    const name = variantName(variant, products);
    if (variant.price !== item.unitPrice) {
      changes.push({ label: `${name}: price`, before: money(item.unitPrice), after: money(variant.price) });
    }
    if (variant.stock !== item.stockAtSummary) {
      changes.push({
        label: `${name}: stock`,
        before: STOCK_LABEL[item.stockAtSummary],
        after: STOCK_LABEL[variant.stock],
      });
    }
  }
  const delivery = deliveryFor(shop, order.insideDhaka);
  if (delivery !== order.delivery) {
    changes.push({ label: "Delivery charge", before: money(order.delivery), after: money(delivery) });
  }
  return changes;
}

export function confirmationMessage(order: Order): string {
  const base = `Dhonnobad ${order.customerName}! Apnar order #${order.orderNo} confirm hoyeche. Delivery charge shoho total ${money(orderTotal(order))}.`;
  if (order.advance?.status !== "received") return base;
  return `${base} Advance ${money(order.advance.amount)} peyechi. Delivery r somoy ${money(codAmount(order))} diben.`;
}

export function codAmount(order: Order): number {
  const paid = order.advance?.status === "received" ? order.advance.amount : 0;
  return Math.max(0, orderTotal(order) - paid);
}
