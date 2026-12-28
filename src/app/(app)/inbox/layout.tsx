import type { Metadata } from "next";
import { InboxLayout } from "@/components/inbox-list";

export const metadata: Metadata = { title: "Inbox" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <InboxLayout>{children}</InboxLayout>;
}
