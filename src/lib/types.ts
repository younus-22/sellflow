// Names follow the planned database tables, in camelCase.

export type Role = "owner" | "moderator";
export type ReplyMode = "off" | "suggest" | "auto_when_closed";
export type StockState = "in_stock" | "preorder" | "out_of_stock";
export type ConvoState = "ai" | "needs_human" | "human" | "closed";
export type MsgAuthor = "customer" | "ai" | "system" | "moderator";
export type MsgStatus = "received" | "draft" | "sending" | "sent" | "failed";
export type MsgKind = "text" | "order_summary" | "handover" | "order_received" | "order_confirmed" | "follow_up";
export type OrderStatus =
  | "collecting"
  | "awaiting_customer"
  | "pending_review"
  | "confirmed"
  | "rejected"
  | "cancelled";

export type Channel = "messenger" | "whatsapp" | "instagram";
export type ChannelStatus = "connected" | "reconnect" | "not_connected";
export type Wallet = "bKash" | "Nagad" | "Rocket";
export type Courier = "Steadfast" | "Pathao" | "RedX" | "Carrybee" | "Paperfly";
export type ShipmentStage = "booked" | "picked_up" | "on_the_way" | "delivered" | "returned";

/** "delivery" asks for the delivery charge in advance, "fixed" asks for `amount`. */
export interface AdvanceRule {
  kind: "none" | "delivery" | "fixed";
  amount: number;
}

export interface Shop {
  name: string;
  mode: ReplyMode;
  openTime: string; // "10:00", Bangladesh time
  closeTime: string;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  advanceInsideDhaka: AdvanceRule;
  advanceOutsideDhaka: AdvanceRule;
  advanceWallet: Wallet;
  advanceNumber: string;
  policies: string;
  monthlyReplyLimit: number;
  repliesUsed: number;
  pageName: string;
  pageStatus: ChannelStatus;
  whatsapp: { handle: string; status: ChannelStatus };
  instagram: { handle: string; status: ChannelStatus };
  defaultCommentReply: string;
  followUpReasonsOff: FollowUpReason[];
}

export interface Product {
  id: string;
  code: string;
  name: string;
  description: string;
  url: string;
  /** Lowest price the AI may agree to. Null means bargaining is off. Customers never see it. */
  minPrice: number | null;
}

export interface Variant {
  id: string;
  productId: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  stock: StockState;
  quantity: number | null;
  preorderNote: string;
  checkedAt: string;
  active: boolean;
}

export type Media =
  | {
      type: "photo";
      description: string; // what the photo shows
      match: { productId: string; by: "code" | "text" | "look"; read?: string } | null;
    }
  | { type: "voice"; seconds: number; transcript: string };

export interface Message {
  id: string;
  author: MsgAuthor;
  status: MsgStatus;
  kind: MsgKind;
  body: string;
  attachments: string[];
  media?: Media;
  error: string | null;
  sentAt: string;
}

export interface Conversation {
  id: string;
  channel: Channel;
  customerName: string;
  state: ConvoState;
  handoverReason: string | null;
  aiPausedUntil: string | null;
  lastCustomerMessageAt: string;
  messages: Message[];
}

export interface OrderItem {
  variantId: string;
  quantity: number;
  /** Price and stock when the summary was sent. Compared with the live values before confirming. */
  unitPrice: number;
  stockAtSummary: StockState;
  /** Taka taken off each unit after bargaining. */
  discount?: number;
}

export interface Advance {
  amount: number;
  wallet: Wallet;
  status: "requested" | "proof_sent" | "received" | "not_received";
  transactionId: string | null;
}

export interface Shipment {
  courier: Courier;
  trackingId: string;
  stage: ShipmentStage;
  events: { stage: ShipmentStage; at: string }[];
}

export interface Order {
  id: string;
  orderNo: number;
  conversationId: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  address: string;
  insideDhaka: boolean;
  /** The price per unit the customer asked for. */
  offeredPrice: number | null;
  delivery: number;
  offer?: { name: string; discount: number };
  advance?: Advance;
  shipment?: Shipment;
  items: OrderItem[];
  note: string;
  rejectReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

/** Orders a phone number placed before the ones in this workspace. */
export interface CustomerHistory {
  phone: string;
  name: string;
  delivered: number;
  returned: number;
  spent: number;
}

export type OfferKind = "percent" | "flat" | "multi_buy" | "free_delivery";

export interface Offer {
  id: string;
  name: string;
  kind: OfferKind;
  /** Percent for "percent", taka otherwise. Unused for "free_delivery". */
  value: number;
  /** Items needed, for "multi_buy". */
  minItems: number;
  productId: string | null; // null covers every product
  active: boolean;
}

export type FollowUpReason = "back_in_stock" | "commented" | "asked_price" | "gave_number" | "cancelled" | "returned" | "review" | "repeat";
export type FollowUpOutcome = "ordered" | "done" | "not_interested";

export interface FollowUp {
  id: string;
  reason: FollowUpReason;
  customerName: string;
  phone: string | null;
  conversationId: string | null;
  detail: string;
  note: string;
  dueAt: string;
  outcome: FollowUpOutcome | null;
}

/** Someone waiting for a variant to come back in stock. */
export interface StockWait {
  variantId: string;
  customerName: string;
  phone: string | null;
  conversationId: string | null;
}

export type PostNetwork = "Facebook" | "Instagram";

export interface Post {
  id: string;
  caption: string;
  networks: PostNetwork[];
  status: "published" | "scheduled";
  at: string;
  productId: string | null;
  stats: { comments: number; chats: number; orders: number; sales: number };
}

export interface PostComment {
  id: string;
  postId: string;
  network: PostNetwork;
  author: string;
  body: string;
  at: string;
  reply: { body: string; by: "Auto reply" | "Owner" | "Moderator" } | null;
}

export interface CommentRule {
  id: string;
  keywords: string[];
  match: "contains" | "exact";
  reply: string;
}

export interface AdCampaign {
  id: string;
  name: string;
  channel: Channel;
  productId: string | null;
  spend: number;
  chats: number;
  orders: number;
  sales: number;
}

export interface Workspace {
  shop: Shop;
  products: Product[];
  variants: Variant[];
  conversations: Conversation[];
  orders: Order[];
  history: CustomerHistory[];
  offers: Offer[];
  followUps: FollowUp[];
  stockWaits: StockWait[];
  posts: Post[];
  comments: PostComment[];
  commentRules: CommentRule[];
  ads: AdCampaign[];
}
