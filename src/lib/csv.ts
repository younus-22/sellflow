import type { StockState, Variant } from "./types";

export const CSV_COLUMNS = [
  "product_code",
  "product_name",
  "description",
  "url",
  "sku",
  "color",
  "size",
  "price_bdt",
  "stock",
  "quantity",
  "preorder_note",
] as const;

export interface InventoryRow {
  productCode: string;
  productName: string;
  description: string;
  url: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  stock: StockState;
  quantity: number | null;
  preorderNote: string;
}

export interface RowError {
  row: number; // as shown in a spreadsheet, so the header is row 1
  message: string;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") field += char;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Checks every row. Any error means nothing may be imported. */
export function readInventory(text: string): { rows: InventoryRow[]; errors: RowError[] } {
  const [header = [], ...body] = parseCsv(text);
  const names = header.map((name) => name.trim().toLowerCase());
  const missing = CSV_COLUMNS.filter((column) => !names.includes(column));
  if (missing.length) {
    return { rows: [], errors: [{ row: 1, message: `Missing columns: ${missing.join(", ")}` }] };
  }

  const rows: InventoryRow[] = [];
  const errors: RowError[] = [];
  const seen = new Map<string, number>();

  body.forEach((cells, index) => {
    if (cells.every((cell) => !cell.trim())) return;
    const row = index + 2;
    const get = (column: (typeof CSV_COLUMNS)[number]) => (cells[names.indexOf(column)] ?? "").trim();
    const fail = (message: string) => errors.push({ row, message });

    for (const column of ["product_code", "product_name", "sku"] as const) {
      if (!get(column)) fail(`${column} is empty`);
    }
    const sku = get("sku");
    if (sku && seen.has(sku)) fail(`SKU ${sku} is already used in row ${seen.get(sku)}`);
    else if (sku) seen.set(sku, row);

    if (!/^[1-9]\d*$/.test(get("price_bdt"))) {
      fail(`price_bdt must be a whole number above 0, not "${get("price_bdt")}"`);
    }
    if (!["in_stock", "preorder", "out_of_stock"].includes(get("stock"))) {
      fail(`stock must be in_stock, preorder or out_of_stock, not "${get("stock")}"`);
    }
    if (get("quantity") && !/^\d+$/.test(get("quantity"))) {
      fail(`quantity must be a whole number or empty, not "${get("quantity")}"`);
    }

    rows.push({
      productCode: get("product_code"),
      productName: get("product_name"),
      description: get("description"),
      url: get("url"),
      sku,
      color: get("color"),
      size: get("size"),
      price: Number(get("price_bdt")),
      stock: get("stock") as StockState,
      quantity: get("quantity") ? Number(get("quantity")) : null,
      preorderNote: get("preorder_note"),
    });
  });

  if (!rows.length && !errors.length) errors.push({ row: 2, message: "The file has no products" });
  return { rows: errors.length ? [] : rows, errors };
}

export function compareInventory(rows: InventoryRow[], variants: Variant[]) {
  const incoming = new Set(rows.map((row) => row.sku));
  const existing = new Set(variants.map((variant) => variant.sku));
  return {
    added: rows.filter((row) => !existing.has(row.sku)).length,
    updated: rows.filter((row) => existing.has(row.sku)).length,
    deactivated: variants.filter((variant) => variant.active && !incoming.has(variant.sku)).length,
  };
}
