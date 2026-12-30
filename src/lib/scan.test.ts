import { describe, expect, it } from "vitest";
import { products, variants } from "../data/products";
import { aliSign, hiobuyHits, searchLinks, taobaoSign } from "./marketplaces";
import { knownSkus, matchInventory, readImageDataUrl } from "./scan";

const stock = variants(Date.now());

describe("inventory scan", () => {
  it("matches a black block heel to the shop's Meher stock", () => {
    const hits = matchInventory(
      { description: "Black block heel shoe", searchTerms: "black block heel", color: "Black", kind: "heel" },
      products,
      stock,
    );
    expect(hits.some((hit) => hit.sku.startsWith("N-101-BLK"))).toBe(true);
    expect(hits.every((hit) => hit.name === "Meher Block Heel")).toBe(true);
  });

  it("does not match every heel just because the photo is a heel", () => {
    const hits = matchInventory(
      { description: "blue high heel shoes with floral print", searchTerms: "floral print heels", color: "blue", kind: "heel" },
      products,
      stock,
    );
    expect(hits).toEqual([]);
  });

  it("does not treat a plain black shoe as every black item", () => {
    const hits = matchInventory(
      { description: "A plain black shoe", searchTerms: "black shoe", color: "black", kind: "shoe" },
      products,
      stock,
    );
    expect(hits).toEqual([]);
  });

  it("ignores a made-up sku", () => {
    expect(knownSkus(["N-101-BLK-38", "FAKE-SKU"], stock)).toEqual(["N-101-BLK-38"]);
  });

  it("accepts a small jpeg data url and rejects other files", () => {
    const jpeg = `data:image/jpeg;base64,${"A".repeat(80)}`;
    expect(readImageDataUrl(jpeg)?.mime).toBe("image/jpeg");
    expect(readImageDataUrl("data:text/plain;base64,AAAA")).toBeNull();
  });
});

describe("marketplace helpers", () => {
  it("builds public search links from the scan words", () => {
    expect(searchLinks("black heel")?.taobao).toContain("s.taobao.com/search?q=black%20heel");
    expect(searchLinks("black heel")?.ali).toContain("s.1688.com");
  });

  it("signs a Taobao request", () => {
    expect(taobaoSign({ b: "2", a: "1" }, "secret")).toMatch(/^[A-F0-9]{32}$/);
  });

  it("matches the official 1688 signature example", () => {
    expect(aliSign("param2/1/system/currentTime/1000000", { b: "2", a: "1" }, "test123")).toBe("33E54F4F7B989E3E0E912D3FBD2F1A03CA7CCE88");
  });

  it("reads a HIOBuy product row", () => {
    const hits = hiobuyHits("1688", [
      {
        title: { original: "黑色高跟鞋", translated: "Black high heel" },
        price: { display_amount: 39.9, promotion_amount: 29.9 },
        source_url: "https://detail.1688.com/offer/1.html",
        image: "https://img.example/shoe.jpg",
      },
    ]);
    expect(hits).toEqual([
      {
        site: "1688",
        title: "Black high heel",
        price: "¥29.9",
        url: "https://detail.1688.com/offer/1.html",
        image: "https://img.example/shoe.jpg",
      },
    ]);
  });

  it("drops an adult marketplace title", () => {
    expect(
      hiobuyHits("1688", [
        { title: "Foot fetish heels", price: { display_amount: 10 }, source_url: "https://detail.1688.com/offer/2.html" },
        { title: "Blue floral heel", price: { display_amount: 36 }, source_url: "https://detail.1688.com/offer/3.html" },
      ]).map((hit) => hit.title),
    ).toEqual(["Blue floral heel"]);
  });
});
