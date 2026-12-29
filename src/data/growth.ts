import type { AdCampaign, CommentRule, CustomerHistory, FollowUp, Offer, Post, PostComment, StockWait } from "@/lib/types";

// Sample customers, offers and follow-ups. Customers and numbers are invented.
export const sampleHistory: CustomerHistory[] = [
  { phone: "01700000104", name: "Nusrat Jahan", delivered: 9, returned: 1, spent: 16840 },
  { phone: "01700000105", name: "Tania Akter", delivered: 4, returned: 2, spent: 5920 },
  { phone: "01700000106", name: "সাব্বির হোসেন", delivered: 1, returned: 3, spent: 1630 },
  { phone: "01700000101", name: "Jahid Hasan", delivered: 5, returned: 0, spent: 11250 },
  { phone: "01700000108", name: "Lamia Sarker", delivered: 3, returned: 1, spent: 7410 },
  { phone: "01700000099", name: "Joya Rani", delivered: 6, returned: 0, spent: 8830 },
  { phone: "01700000098", name: "Sohel Rana", delivered: 1, returned: 2, spent: 2020 },
];

export const sampleOffers: Offer[] = [
  { id: "o1", name: "Two-pair offer", kind: "multi_buy", value: 300, minItems: 2, productId: null, active: true },
  { id: "o2", name: "Winter sandal sale", kind: "percent", value: 10, minItems: 1, productId: "p3", active: true },
  { id: "o3", name: "Sneaker free delivery", kind: "free_delivery", value: 0, minItems: 1, productId: "p6", active: false },
];

export function sampleFollowUps(now: number): FollowUp[] {
  const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
  return [
    { id: "f1", reason: "asked_price", customerName: "Orin Haque", phone: null, conversationId: "c20", detail: "Asked about Rupa Loafer, Black, 39 (৳1,890) and went quiet.", note: "", dueAt: at(-140), outcome: null },
    { id: "f2", reason: "returned", customerName: "Sohel Rana", phone: "01700000098", conversationId: "c19", detail: "RedX returned order #98. Ask why, and whether to send it again.", note: "", dueAt: at(-120), outcome: null },
    { id: "f3", reason: "gave_number", customerName: "Poly Begum", phone: "01700000201", conversationId: null, detail: "Gave a phone number for Dhansiri Nagra, Red, 38, but no address.", note: "Call after lunch.", dueAt: at(-90), outcome: null },
    { id: "f4", reason: "back_in_stock", customerName: "Sumi Akter", phone: "01700000202", conversationId: "c15", detail: "Dhansiri Nagra, Red, 38 is back in stock.", note: "", dueAt: at(-45), outcome: null },
    { id: "f5", reason: "cancelled", customerName: "Nadia Islam", phone: "01700000203", conversationId: null, detail: "Cancelled a Tista Sneaker order because size 39 was missing.", note: "", dueAt: at(26 * 60), outcome: null },
    { id: "f6", reason: "repeat", customerName: "Hasan Ali", phone: "01700000204", conversationId: null, detail: "Last bought a month ago.", note: "", dueAt: at(-300), outcome: null },
    { id: "f7", reason: "review", customerName: "Joya Rani", phone: "01700000099", conversationId: "c18", detail: "Received order #99.", note: "Happy with the fit.", dueAt: at(-600), outcome: "done" },
  ];
}

export const sampleStockWaits: StockWait[] = [
  { variantId: "N-103-WHT-37", customerName: "Mahin Chowdhury", phone: "01700000205", conversationId: "c13" },
];

// Marketing ----------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;
const NO_STATS = { comments: 0, chats: 0, orders: 0, sales: 0 };

export function samplePosts(now: number): Post[] {
  const at = (days: number) => new Date(now + days * DAY).toISOString();
  return [
    { id: "s1", caption: "Notun eseche Shopno Party Heel, gold ar silver e. Biye ba onno je kono onushthaner jonno.", networks: ["Facebook", "Instagram"], status: "published", at: at(-2), productId: "p4", stats: { comments: 42, chats: 23, orders: 8, sales: 20240 } },
    { id: "s2", caption: "Hand-stitched Dhansiri Nagra. Light, soft and made for long days.", networks: ["Instagram"], status: "published", at: at(-6), productId: "p5", stats: { comments: 27, chats: 14, orders: 6, sales: 7980 } },
    { id: "s3", caption: "Meher Block Heel: 2 inch heel with a padded sole for office days.", networks: ["Facebook"], status: "published", at: at(-11), productId: "p1", stats: { comments: 18, chats: 7, orders: 2, sales: 3260 } },
    { id: "s4", caption: "Tista Sneaker, light enough for every day. Order in a message.", networks: ["Facebook", "Instagram"], status: "scheduled", at: at(2), productId: "p6", stats: NO_STATS },
  ];
}

export function sampleComments(now: number): PostComment[] {
  const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  return [
    { id: "k1", postId: "s1", network: "Facebook", author: "Mou Akter", body: "Eta ki heel beshi uchu? Sara din pore thaka jabe?", at: at(12), reply: null },
    { id: "k2", postId: "s1", network: "Instagram", author: "eshita.rahman", body: "Price koto?", at: at(35), reply: { body: "Dhonnobad! Dam jante amader inbox e ekta message din.", by: "Auto reply" } },
    { id: "k3", postId: "s2", network: "Instagram", author: "rina_writes", body: "Do you have this in 41?", at: at(70), reply: null },
    { id: "k4", postId: "s1", network: "Facebook", author: "Sadia Afrin", body: "খুব সুন্দর!", at: at(140), reply: { body: "Onek dhonyobad!", by: "Moderator" } },
    { id: "k5", postId: "s3", network: "Facebook", author: "Liza Moni", body: "Chattogram e delivery hobe?", at: at(400), reply: { body: "Ji, saradesh e delivery dei. Details er jonno inbox korun.", by: "Auto reply" } },
  ];
}

export const sampleRules: CommentRule[] = [
  { id: "r1", keywords: ["price", "dam", "koto", "দাম", "pp"], match: "contains", reply: "Dhonnobad! Dam jante amader inbox e ekta message din." },
  { id: "r2", keywords: ["delivery", "ডেলিভারি"], match: "contains", reply: "Ji, saradesh e delivery dei. Details er jonno inbox korun." },
];

export const sampleAds: AdCampaign[] = [
  { id: "a1", name: "Party heels for wedding season", channel: "messenger", productId: "p4", spend: 4000, chats: 86, orders: 17, sales: 43010 },
  { id: "a2", name: "Everyday sneakers", channel: "whatsapp", productId: "p6", spend: 3200, chats: 54, orders: 7, sales: 15610 },
  { id: "a3", name: "Nagra weekend reel", channel: "instagram", productId: "p5", spend: 3500, chats: 38, orders: 2, sales: 2660 },
];

/** Messages over the last 90 days. Rows run Saturday to Friday, columns are 4-hour blocks from midnight. */
export const busiestTimes: number[][] = [
  [14, 2, 9, 18, 26, 52],
  [9, 1, 8, 14, 21, 40],
  [8, 1, 7, 13, 20, 37],
  [8, 2, 8, 15, 22, 39],
  [10, 1, 7, 14, 23, 43],
  [13, 2, 9, 17, 29, 58],
  [16, 3, 11, 24, 33, 49],
];
