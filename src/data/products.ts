import type { Product, StockState, Variant } from "@/lib/types";

// Sample products. Replace them here, or import a CSV on the Products page.
export const products: Product[] = [
  { id: "p1", code: "N-101", name: "Meher Block Heel", description: "2 inch block heel, padded sole", url: "", minPrice: null },
  { id: "p2", code: "N-102", name: "Rupa Loafer", description: "Soft sole, slip-on", url: "", minPrice: null },
  { id: "p3", code: "N-103", name: "Jhum Flat Sandal", description: "Flat sandal with ankle strap", url: "", minPrice: 900 },
  { id: "p4", code: "N-104", name: "Shopno Party Heel", description: "3 inch heel with stone work", url: "", minPrice: 2300 },
  { id: "p5", code: "N-105", name: "Dhansiri Nagra", description: "Hand-stitched nagra", url: "", minPrice: null },
  { id: "p6", code: "N-106", name: "Tista Sneaker", description: "Light everyday sneaker", url: "", minPrice: 2000 },
];

type Row = [productId: string, sku: string, color: string, size: string, price: number, stock: StockState, quantity: number | null, note?: string];

const rows: Row[] = [
  ["p1", "N-101-BLK-37", "Black", "37", 1550, "in_stock", 3],
  ["p1", "N-101-BLK-38", "Black", "38", 1550, "in_stock", 2],
  ["p1", "N-101-NUD-38", "Nude", "38", 1550, "out_of_stock", 0],
  ["p1", "N-101-NUD-39", "Nude", "39", 1550, "in_stock", 1],
  ["p2", "N-102-BRN-38", "Brown", "38", 1890, "preorder", null, "18 to 22 working days"],
  ["p2", "N-102-BRN-39", "Brown", "39", 1890, "preorder", null, "18 to 22 working days"],
  ["p2", "N-102-BLK-39", "Black", "39", 1890, "in_stock", 4],
  ["p3", "N-103-TAN-36", "Tan", "36", 990, "in_stock", 6],
  ["p3", "N-103-TAN-37", "Tan", "37", 990, "in_stock", 5],
  ["p3", "N-103-WHT-37", "White", "37", 990, "out_of_stock", 0],
  ["p4", "N-104-GLD-38", "Gold", "38", 2450, "in_stock", 2],
  ["p4", "N-104-SLV-38", "Silver", "38", 2450, "preorder", null, "15 to 20 working days"],
  ["p5", "N-105-RED-37", "Red", "37", 1250, "in_stock", 3],
  ["p5", "N-105-RED-38", "Red", "38", 1250, "in_stock", 2],
  ["p6", "N-106-WHT-40", "White", "40", 2150, "in_stock", 7],
  ["p6", "N-106-WHT-41", "White", "41", 2150, "in_stock", 4],
];

export function variants(now: number): Variant[] {
  const checkedAt = new Date(now - 26 * 60 * 60 * 1000).toISOString();
  return rows.map(([productId, sku, color, size, price, stock, quantity, preorderNote = ""]) => ({
    id: sku,
    productId,
    sku,
    color,
    size,
    price,
    stock,
    quantity,
    preorderNote,
    checkedAt,
    active: true,
  }));
}
