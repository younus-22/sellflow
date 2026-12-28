import { describe, expect, it } from "vitest";
import { products, variants } from "../data/products";
import { sampleOrders } from "../data/orders";
import { shop } from "../data/shop";
import { sampleConversations } from "../data/conversations";
import { compareInventory, readInventory } from "./csv";
import { normalizePhone, orderChanges, orderTotal } from "./orders";
import { duringLastNight, formatHour, isShopOpen, lastNight } from "./time";

const dhaka = (text: string) => new Date(`${text}+06:00`).getTime();
const HEADER =
  "product_code,product_name,description,url,sku,color,size,price_bdt,stock,quantity,preorder_note";

describe("phone numbers", () => {
  it.each(["01712345678", "+8801712345678", "০১৭১২৩৪৫৬৭৮", "01712-345678"])("accepts %s", (input) => {
    expect(normalizePhone(input)).toBe("01712345678");
  });
  it("refuses short numbers", () => expect(normalizePhone("12345")).toBeNull());
});

describe("opening hours", () => {
  it("is closed at 23:00 and open at 11:00", () => {
    expect(isShopOpen(dhaka("2026-12-28T23:00"), "10:00", "22:00")).toBe(false);
    expect(isShopOpen(dhaka("2026-12-28T11:00"), "10:00", "22:00")).toBe(true);
  });
  it("handles opening hours that cross midnight", () => {
    expect(isShopOpen(dhaka("2026-12-28T01:00"), "18:00", "02:00")).toBe(true);
    expect(isShopOpen(dhaka("2026-12-28T03:00"), "18:00", "02:00")).toBe(false);
  });
  it("finds last night in the afternoon and before opening", () => {
    const night = { start: dhaka("2026-12-27T22:00"), end: dhaka("2026-12-28T10:00") };
    expect(lastNight(dhaka("2026-12-28T16:00"), "10:00", "22:00")).toEqual(night);
    expect(lastNight(dhaka("2026-12-29T02:00"), "10:00", "22:00")).toEqual(night);
  });
  it("places sample times on both sides of midnight", () => {
    const now = dhaka("2026-12-28T16:00");
    expect(duringLastNight(now, "23:42")).toBe(dhaka("2026-12-27T23:42"));
    expect(duringLastNight(now, "01:15")).toBe(dhaka("2026-12-28T01:15"));
  });
  it("writes hours the way the mode label needs", () => {
    expect([formatHour("22:00"), formatHour("10:00"), formatHour("00:30")]).toEqual(["10 pm", "10 am", "12:30 am"]);
  });
});

describe("orders", () => {
  const now = dhaka("2026-12-28T16:00");
  const order = sampleOrders(now).find((o) => o.orderNo === 104)!;

  it("adds items and delivery", () => expect(orderTotal(order)).toBe(1530));

  it("shows a price change before confirming", () => {
    const changes = orderChanges(order, variants(now), products, shop);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ before: "৳1,450", after: "৳1,550" });
  });
});

describe("inventory file", () => {
  it("reads quoted commas and empty quantities", () => {
    const { rows, errors } = readInventory(
      `${HEADER}\r\nT-1,"Heel, block",,,T-1-38,Black,38,1450,in_stock,,\r\n`,
    );
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ productName: "Heel, block", price: 1450, quantity: null });
  });
  it("stops the whole import when one row is wrong", () => {
    const { rows, errors } = readInventory(
      `${HEADER}\nT-1,Heel,,,A,Black,38,1450,in_stock,4,\nT-1,Heel,,,A,Black,39,14.5,maybe,x,`,
    );
    expect(rows).toEqual([]);
    expect(errors.map((e) => e.row)).toEqual([3, 3, 3, 3]);
  });
  it("names missing columns", () => {
    expect(readInventory("sku,color\nA,Black").errors[0].message).toContain("product_code");
  });
  it("counts new, updated and deactivated variants", () => {
    const current = variants(0);
    const row = { ...readInventory(`${HEADER}\nN,New,,,NEW-1,,,100,in_stock,,`).rows[0] };
    const result = compareInventory([row, { ...row, sku: current[0].sku }], current);
    expect(result).toEqual({ added: 1, updated: 1, deactivated: current.length - 1 });
  });
});

describe("sample data", () => {
  it("only points to records that exist", () => {
    const now = dhaka("2026-12-28T16:00");
    const variantIds = new Set(variants(now).map((v) => v.id));
    const convoIds = new Set(sampleConversations(now).map((c) => c.id));
    const productIds = new Set(products.map((p) => p.id));
    for (const order of sampleOrders(now)) {
      expect(convoIds.has(order.conversationId)).toBe(true);
      expect(normalizePhone(order.phone)).toBe(order.phone);
      for (const item of order.items) expect(variantIds.has(item.variantId)).toBe(true);
    }
    for (const variant of variants(now)) expect(productIds.has(variant.productId)).toBe(true);
  });
});
