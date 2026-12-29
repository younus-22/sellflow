import { describe, expect, it } from "vitest";
import { sampleConversations } from "../data/conversations";
import { sampleAds, sampleComments, sampleFollowUps, sampleHistory, sampleOffers, samplePosts, sampleRules, sampleStockWaits } from "../data/growth";
import { sampleOrders } from "../data/orders";
import { products, variants } from "../data/products";
import { shop } from "../data/shop";
import { codAmount, orderTotal } from "./orders";
import { advanceFor, bookingBlock, counterOffer, customerFor, dueFollowUps, matchComment, offerDiscount, reachFor, readBargain, riskOf } from "./sales";
import { fromDhakaInput, toDhakaInput } from "./time";

const now = new Date("2026-12-28T16:00:00+06:00").getTime();
const orders = sampleOrders(now);
const stock = variants(now);
const chats = sampleConversations(now);
const order = orders.find((o) => o.orderNo === 104)!; // ৳1,450 + ৳80

describe("bargaining", () => {
  it("counters inside the range and keeps the limit private", () => {
    expect(counterOffer(2450, 2300, 2000)).toBe(2340);
    expect(counterOffer(2450, 2300, 2400)).toBe(2400);
  });
  it("never leaves the range", () => {
    for (const [price, min] of [[2450, 2300], [999, 998], [1005, 1003], [990, 1200]]) {
      for (const asked of [1, min - 1, min, price - 1, price + 50]) {
        const offer = counterOffer(price, min, asked);
        expect(offer).toBeGreaterThanOrEqual(Math.min(min, price));
        expect(offer).toBeLessThanOrEqual(price);
      }
    }
  });
  it("reads a product code and an offer", () => {
    expect(readBargain("n-104 2,200 te diben?", products)).toMatchObject({ product: { id: "p4" }, asked: 2200 });
    expect(readBargain("N-103 ৮৫০ taka?", products)?.asked).toBe(850);
    expect(readBargain("10% discount hobe?", products)).toBeNull();
  });
});

describe("offers and payments", () => {
  const [multi, percent] = sampleOffers;
  it("only applies offers that fit", () => {
    const one = { delivery: 80, items: [{ variantId: "N-103-TAN-36", quantity: 1, unitPrice: 990, stockAtSummary: "in_stock" as const }] };
    expect(offerDiscount(multi, one, stock)).toBe(0);
    expect(offerDiscount(multi, { ...one, items: [{ ...one.items[0], quantity: 2 }] }, stock)).toBe(300);
    expect(offerDiscount(percent, one, stock)).toBe(99);
  });
  it("takes discounts and received advances off the total", () => {
    const changed = { ...order, offer: { name: "Sale", discount: 100 }, advance: { amount: 80, wallet: "bKash" as const, status: "proof_sent" as const, transactionId: "X" } };
    expect(orderTotal(changed)).toBe(1430);
    expect(codAmount(changed)).toBe(1430);
    expect(bookingBlock({ ...changed, status: "confirmed" })).not.toBeNull();
    const paid = { ...changed, status: "confirmed" as const, advance: { ...changed.advance, status: "received" as const } };
    expect(codAmount(paid)).toBe(1350);
    expect(bookingBlock(paid)).toBeNull();
  });
  it("follows the advance rules", () => {
    expect(advanceFor(shop, { ...order, insideDhaka: true })).toBe(0);
    expect(advanceFor(shop, { ...order, insideDhaka: false })).toBe(130);
  });
});

describe("customers and follow-ups", () => {
  it("rates return risk", () => {
    expect(riskOf({ delivered: 1, returned: 1 })).toBe("new");
    expect(riskOf({ delivered: 8, returned: 2 })).toBe("reliable");
    expect(riskOf({ delivered: 4, returned: 2 })).toBe("mixed");
    expect(customerFor({ history: sampleHistory, orders }, "01700000098")).toMatchObject({ risk: "risky", returned: 3 });
  });
  it("hides later follow-ups and reasons that are off", () => {
    const ids = dueFollowUps({ shop, followUps: sampleFollowUps(now) }, now).map((f) => f.id);
    expect(ids).toEqual(["f1", "f2", "f3", "f4"]);
  });
  it("chooses an allowed way to reach someone", () => {
    const chat = (id: string) => chats.find((c) => c.id === id);
    expect(reachFor(chat("c20"), null, now)).toBe("chat");
    expect(reachFor(chat("c15"), "01700000202", now)).toBe("template");
    expect(reachFor(chat("c19"), "01700000098", now)).toBe("call");
    expect(reachFor(chat("c19"), null, now)).toBe("none");
  });
});

describe("marketing", () => {
  it("matches whole keywords", () => {
    expect(matchComment("Price koto?", sampleRules)?.id).toBe("r1");
    expect(matchComment("happy with it", sampleRules)).toBeUndefined();
  });
  it("round-trips Bangladesh time", () => expect(fromDhakaInput(toDhakaInput(now))).toBe(now));
});

it("sample links point to records that exist", () => {
  const linked = [...sampleFollowUps(now), ...sampleStockWaits];
  for (const x of linked) if (x.conversationId) expect(chats.find((c) => c.id === x.conversationId)?.customerName).toBe(x.customerName);
  for (const o of orders) expect(chats.find((c) => c.id === o.conversationId)?.customerName).toBe(o.customerName);
  for (const w of sampleStockWaits) expect(stock.some((v) => v.id === w.variantId)).toBe(true);
  for (const x of [...sampleOffers, ...sampleAds, ...samplePosts(now)]) if (x.productId) expect(products.some((p) => p.id === x.productId)).toBe(true);
  for (const c of sampleComments(now)) expect(samplePosts(now).some((p) => p.id === c.postId)).toBe(true);
  for (const c of sampleComments(now)) expect(Boolean(matchComment(c.body, sampleRules))).toBe(c.reply?.by === "Auto reply");
});
