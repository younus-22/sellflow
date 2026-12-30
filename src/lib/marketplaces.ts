import { createHash, createHmac } from "node:crypto";

export type MarketSite = "taobao" | "1688";

export interface MarketHit {
  site: MarketSite;
  title: string;
  price: string | null;
  url: string | null;
  image: string | null;
}

export interface MarketResult {
  site: MarketSite;
  status: "ok" | "needs_keys" | "error" | "skipped";
  message: string;
  hits: MarketHit[];
  searchUrl: string | null;
}

const TAOBAO_KEYS = ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET", "TAOBAO_ADZONE_ID"] as const;
const ALI_KEYS = ["ALI1688_APP_KEY", "ALI1688_APP_SECRET", "ALI1688_ACCESS_TOKEN"] as const;

function hiobuyKey(): string {
  return process.env.HIOBUY_API_KEY?.trim() ?? "";
}

function yuan(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return `¥${value}`;
  if (typeof value === "string" && value.trim()) return value.trim().startsWith("¥") ? value.trim() : `¥${value.trim()}`;
  return null;
}

function localizedTitle(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  const row = value as Record<string, unknown>;
  return pick(row, ["translated", "original"]);
}

export function hiobuyHits(site: MarketSite, items: unknown): MarketHit[] {
  return asList(items)
    .map((row) => {
      const price = row.price && typeof row.price === "object" ? (row.price as Record<string, unknown>) : null;
      return {
        site,
        title: localizedTitle(row.title),
        price: yuan(price?.promotion_amount ?? price?.display_amount ?? row.price),
        url: httpsUrl(pick(row, ["source_url", "url"])),
        image: httpsUrl(pick(row, ["image"])),
      };
    })
    .filter((hit) => hit.title && !/fetish|porn|transvestite|cross-dressing/i.test(hit.title))
    .slice(0, 6);
}

async function searchHiobuy(site: MarketSite, imageBase64: string, terms: string): Promise<MarketResult> {
  const links = searchLinks(terms);
  const searchUrl = site === "taobao" ? (links?.taobao ?? null) : (links?.ali ?? null);
  const name = site === "taobao" ? "Taobao" : "1688";
  try {
    const response = await fetch("https://api.hiobuy.com/v1/products/search-by-image", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hiobuyKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: site,
        image_base64: imageBase64,
        page: 1,
        page_size: 10,
        language: "en",
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = (await response.json()) as Record<string, unknown>;
    const problem = data.error && typeof data.error === "object" ? (data.error as Record<string, unknown>) : data;
    const code = pick(problem, ["code"]);
    if (response.status === 403 || code === "PAID_SUBSCRIPTION_REQUIRED") {
      return {
        site,
        status: "needs_keys",
        message: `${name} photo search needs a paid HIOBuy plan. No ${name} listings were loaded.`,
        hits: [],
        searchUrl,
      };
    }
    if (!response.ok) {
      return {
        site,
        status: "error",
        message: pick(problem, ["message"]) || `${name} photo search failed.`,
        hits: [],
        searchUrl,
      };
    }
    const hits = hiobuyHits(site, data.items);
    return {
      site,
      status: "ok",
      message: hits.length ? `Found ${hits.length} similar items on ${name}.` : `${name} returned no similar items.`,
      hits,
      searchUrl,
    };
  } catch {
    return {
      site,
      status: "error",
      message: `${name} photo search did not answer.`,
      hits: [],
      searchUrl,
    };
  }
}

export function searchLinks(terms: string): { taobao: string; ali: string } | null {
  const query = terms.trim();
  if (!query) return null;
  const encoded = encodeURIComponent(query);
  return {
    taobao: `https://s.taobao.com/search?q=${encoded}`,
    ali: `https://s.1688.com/selloffer/offer_search.htm?keywords=${encoded}`,
  };
}

export function taobaoSign(params: Record<string, string>, secret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}${params[key]}`)
    .join("");
  return createHash("md5").update(`${secret}${payload}${secret}`, "utf8").digest("hex").toUpperCase();
}

export function aliSign(urlPath: string, params: Record<string, string>, secret: string): string {
  const payload =
    urlPath +
    Object.keys(params)
      .sort()
      .map((key) => `${key}${params[key]}`)
      .join("");
  return createHmac("sha1", secret).update(payload, "utf8").digest("hex").toUpperCase();
}

export function taobaoTimestamp(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

function missing(names: readonly string[]): boolean {
  return names.some((name) => !process.env[name]?.trim());
}

function asList(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.filter((item) => item && typeof item === "object") as Record<string, unknown>[];
  if (value && typeof value === "object") return [value as Record<string, unknown>];
  return [];
}

function pick(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function httpsUrl(value: string): string | null {
  if (!value) return null;
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  return null;
}

async function postForm(url: string, body: Record<string, string>, ms: number): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(ms),
  });
  if (!response.ok) throw new Error(`The marketplace answered with ${response.status}.`);
  return response.json();
}

export async function searchTaobao(imageBase64: string, terms: string): Promise<MarketResult> {
  if (hiobuyKey()) return searchHiobuy("taobao", imageBase64, terms);
  const links = searchLinks(terms);
  if (missing(TAOBAO_KEYS)) {
    return {
      site: "taobao",
      status: "needs_keys",
      message: "Taobao image search needs the affiliate app key, secret and ad zone. No Taobao listings were loaded.",
      hits: [],
      searchUrl: links?.taobao ?? null,
    };
  }
  if (imageBase64.length > 200_000) {
    return {
      site: "taobao",
      status: "error",
      message: "The photo is too large for Taobao image search. Try a smaller photo.",
      hits: [],
      searchUrl: links?.taobao ?? null,
    };
  }

  const params: Record<string, string> = {
    method: "taobao.tbk.dg.image.ecognition.list.query",
    app_key: process.env.TAOBAO_APP_KEY!.trim(),
    timestamp: taobaoTimestamp(),
    format: "json",
    v: "2.0",
    sign_method: "md5",
    simplify: "true",
    img: imageBase64,
    adzone_id: process.env.TAOBAO_ADZONE_ID!.trim(),
    identifier_type: "OAID_MD5",
    identifier_value: createHash("md5")
      .update(process.env.TAOBAO_IDENTIFIER?.trim() || "sellflow-shop", "utf8")
      .digest("hex"),
  };
  params.sign = taobaoSign(params, process.env.TAOBAO_APP_SECRET!.trim());

  try {
    const data = (await postForm("https://eco.taobao.com/router/rest", params, 12_000)) as Record<string, unknown>;
    const error = data.error_response as Record<string, unknown> | undefined;
    if (error) {
      return {
        site: "taobao",
        status: "error",
        message: pick(error, ["sub_msg", "msg"]) || "Taobao refused the image search.",
        hits: [],
        searchUrl: links?.taobao ?? null,
      };
    }
    const root = (data.tbk_dg_image_ecognition_list_query_response as Record<string, unknown> | undefined) ?? data;
    const nested = root.data as Record<string, unknown> | undefined;
    const infos = nested?.item_infos as Record<string, unknown> | unknown[] | undefined;
    const rows = asList(Array.isArray(infos) ? infos : (infos as Record<string, unknown> | undefined)?.item_info ?? infos);
    const hits = rows
      .map((row) => ({
        site: "taobao" as const,
        title: pick(row, ["item_title", "title"]),
        price: pick(row, ["zk_final_price", "sale_price"]) || null,
        url: httpsUrl(pick(row, ["cps_url", "coupon_url"])),
        image: httpsUrl(pick(row, ["img", "pic_url"])),
      }))
      .filter((hit) => hit.title)
      .slice(0, 6);
    return {
      site: "taobao",
      status: "ok",
      message: hits.length ? `Found ${hits.length} similar items on Taobao.` : "Taobao returned no similar items.",
      hits,
      searchUrl: links?.taobao ?? null,
    };
  } catch {
    return {
      site: "taobao",
      status: "error",
      message: "Taobao image search did not answer.",
      hits: [],
      searchUrl: links?.taobao ?? null,
    };
  }
}

export async function search1688(imageDataUrl: string, terms: string): Promise<MarketResult> {
  if (hiobuyKey()) return searchHiobuy("1688", imageDataUrl.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, ""), terms);
  const links = searchLinks(terms);
  if (missing(ALI_KEYS)) {
    return {
      site: "1688",
      status: "needs_keys",
      message: "1688 image search needs the app key, secret and access token. No 1688 listings were loaded.",
      hits: [],
      searchUrl: links?.ali ?? null,
    };
  }

  const appKey = process.env.ALI1688_APP_KEY!.trim();
  const urlPath = `param2/1/com.alibaba.product/alibaba.public.image.similar.offer.search/${appKey}`;
  const params: Record<string, string> = {
    access_token: process.env.ALI1688_ACCESS_TOKEN!.trim(),
    imgBase64: imageDataUrl,
    _aop_timestamp: String(Date.now()),
  };
  if (terms.trim()) params.imageKeywords = terms.trim();
  params._aop_signature = aliSign(urlPath, params, process.env.ALI1688_APP_SECRET!.trim());

  try {
    const data = (await postForm(`https://gw.open.1688.com/openapi/${urlPath}`, params, 12_000)) as Record<string, unknown>;
    if (data.success === false || data.error_code || data.errorCode) {
      return {
        site: "1688",
        status: "error",
        message: pick(data, ["message", "error_message", "errorMessage"]) || "1688 refused the image search.",
        hits: [],
        searchUrl: links?.ali ?? null,
      };
    }
    const rows = asList(data.imageSearchResult ?? data.result);
    const hits = rows
      .map((row) => {
        const offerId = pick(row, ["offerId", "offer_id", "id"]);
        return {
          site: "1688" as const,
          title: pick(row, ["subject", "title", "offerTitle"]),
          price: pick(row, ["price", "minPrice", "consignPrice"]) || null,
          url: httpsUrl(pick(row, ["detailUrl", "offerUrl", "url"])) || (offerId ? `https://detail.1688.com/offer/${offerId}.html` : null),
          image: httpsUrl(pick(row, ["imageUrl", "imgUrl", "picUrl", "image"])),
        };
      })
      .filter((hit) => hit.title)
      .slice(0, 6);
    const page = httpsUrl(pick(data, ["imageSearchUrl"]));
    return {
      site: "1688",
      status: "ok",
      message: hits.length ? `Found ${hits.length} similar items on 1688.` : "1688 returned no similar items.",
      hits,
      searchUrl: page ?? links?.ali ?? null,
    };
  } catch {
    return {
      site: "1688",
      status: "error",
      message: "1688 image search did not answer.",
      hits: [],
      searchUrl: links?.ali ?? null,
    };
  }
}
