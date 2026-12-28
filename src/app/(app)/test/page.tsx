import type { Metadata } from "next";
import { TestChatPage } from "@/components/test-chat";

export const metadata: Metadata = { title: "Test chat" };

export default function Page() {
  return <TestChatPage />;
}
