// Names follow the planned database tables, in camelCase.

export type Role = "owner" | "moderator";
export type ReplyMode = "off" | "suggest" | "auto_when_closed";
export type StockState = "in_stock" | "preorder" | "out_of_stock";
export type ConvoState = "ai" | "needs_human" | "human" | "closed";
export type MsgAuthor = "customer" | "ai" | "system" | "moderator";
export type MsgStatus = "received" | "draft" | "sending" | "sent" | "failed";
export type MsgKind = "text" | "order_summary" | "handover" | "order_received" | "order_confirmed";
export type OrderStatus =
  | "collecting"
  | "awaiting_customer"
  | "pending_review"
  | "confirmed"
  | "rejected"
  | "cancelled";

export interface Shop {
  name: string;
  mode: ReplyMode;
  openTime: string; // "10:00", Bangladesh time
  closeTime: string;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  policies: string;
  monthlyReplyLimit: number;
  repliesUsed: number;
  pageName: string;
  pageStatus: "connected" | "reconnect" | "not_connected";
}

export interface Product {
  id: string;
  code: string;
  name: string;
  description: string;
  url: string;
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

export interface Message {
  id: string;
  author: MsgAuthor;
  status: MsgStatus;
  kind: MsgKind;
  body: string;
  attachments: string[];
  error: string | null;
  sentAt: string;
}

export interface Conversation {
  id: string;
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
  offeredPrice: number | null;
  delivery: number;
  items: OrderItem[];
  note: string;
  rejectReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface Workspace {
  shop: Shop;
  products: Product[];
  variants: Variant[];
  conversations: Conversation[];
  orders: Order[];
}
