import { ChatPane } from "@/components/chat";
import { sampleConversations } from "@/data/conversations";

// The static build needs to know every address in advance.
export function generateStaticParams() {
  return sampleConversations(0).map(({ id }) => ({ id }));
}

export default function Page() {
  return <ChatPane />;
}
