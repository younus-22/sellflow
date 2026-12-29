import type { Shop } from "@/lib/types";

// Sample shop. Replace these values with the real ones.
export const shop: Shop = {
  name: "Nodi Footwear",
  mode: "suggest",
  openTime: "10:00",
  closeTime: "22:00",
  deliveryInsideDhaka: 80,
  deliveryOutsideDhaka: 130,
  advanceInsideDhaka: { kind: "none", amount: 100 },
  advanceOutsideDhaka: { kind: "delivery", amount: 200 },
  advanceWallet: "bKash",
  advanceNumber: "01700000000",
  policies:
    "Exchange within 3 days if the size does not fit and the shoes are unworn.\nThe customer pays the delivery charge for an exchange.\nCash on delivery.",
  monthlyReplyLimit: 2500,
  repliesUsed: 1140,
  pageName: "Nodi Footwear",
  pageStatus: "connected",
  whatsapp: { handle: "01700000000", status: "connected" },
  instagram: { handle: "@nodifootwear.sample", status: "connected" },
  defaultCommentReply: "",
  followUpReasonsOff: ["repeat"],
};
