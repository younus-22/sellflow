import { products, variants } from "@/data/products";
import { chosenModel } from "@/lib/ai-model";
import { search1688, searchTaobao, type MarketResult } from "@/lib/marketplaces";
import { knownSkus, matchInventory, parseScanGuess, readImageDataUrl, type InventoryHit, type ScanGuess } from "@/lib/scan";
import { systemPrompt } from "@/lib/test-chat-prompt";

interface ModelAnswer {
  reply: string;
  skus: string[];
  blockedReason: string | null;
  note: string | null;
  scan: ScanGuess | null;
}

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (content && typeof content === "object" && !Array.isArray(content)) return JSON.stringify(content);
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : ""))
    .join("");
}

function firstObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function parseAnswer(raw: string): ModelAnswer | null {
  const object = firstObject(raw);
  if (!object) return null;
  try {
    const data = JSON.parse(object) as Record<string, unknown>;
    const reply = typeof data.reply === "string" ? data.reply.trim() : "";
    if (!reply) return null;
    return {
      reply,
      skus: Array.isArray(data.skus) ? data.skus.filter((sku): sku is string => typeof sku === "string") : [],
      blockedReason: typeof data.blockedReason === "string" && data.blockedReason.trim() ? data.blockedReason.trim() : null,
      note: typeof data.note === "string" && data.note.trim() ? data.note.trim() : null,
      scan: parseScanGuess(data.scan),
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return fail("The AI key is not set on this server.", 503);

  let body: { message?: unknown; image?: unknown };
  try {
    body = (await request.json()) as { message?: unknown; image?: unknown };
  } catch {
    return fail("Send a message or a photo.", 400);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const image = body.image == null || body.image === "" ? null : readImageDataUrl(body.image);
  if (body.image && !image) return fail("Use a JPG, PNG or WebP photo under 1.5 MB.", 400);
  if (!message && !image) return fail("Send a message or a photo.", 400);
  if (message.length > 2000) return fail("That message is too long.", 400);

  const userText = image
    ? `${message || "Which product is this?"}\nThe customer attached a photo. Identify the product, say whether this shop has it, and fill in scan.`
    : message;
  const content: unknown[] = [{ type: "text", text: userText }];
  if (image) content.push({ type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}` } });

  let raw = "";
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://sellflow-amber-beta.vercel.app",
        "X-Title": "SellFlow",
      },
      body: JSON.stringify({
        model: chosenModel(),
        messages: [
          { role: "system", content: systemPrompt() },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
        max_tokens: 700,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const payload = (await response.json()) as {
      error?: { message?: string };
      choices?: { message?: { content?: unknown } }[];
    };
    if (!response.ok) return fail(payload.error?.message || "The AI could not answer.", 502);
    raw = textOf(payload.choices?.[0]?.message?.content);
  } catch {
    return fail("The AI did not answer in time.", 504);
  }

  const answer = parseAnswer(raw);
  if (!answer) return fail("The AI answer could not be read. Try again.", 502);
  if (answer.blockedReason && answer.blockedReason.length < 24) {
    answer.blockedReason = "This answer was handed to your team. Check the shop policies before you reply.";
  }

  const stock = variants(Date.now());
  const scan = image ? answer.scan : null;
  const inventory: InventoryHit[] = scan ? matchInventory(scan, products, stock) : [];
  const skus = knownSkus(answer.skus, stock);

  let markets: MarketResult[] = [];
  if (image && scan) {
    const terms = scan.searchTerms || scan.description;
    markets = await Promise.all([searchTaobao(image.base64, terms), search1688(`data:${image.mime};base64,${image.base64}`, terms)]);
  }

  return Response.json({
    reply: answer.reply,
    skus,
    blockedReason: answer.blockedReason,
    note: answer.note,
    scan,
    inventory,
    markets,
    model: chosenModel(),
  });
}
