"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { CHANNEL_LABEL } from "@/lib/sales";
import { formatWait, formatWhen } from "@/lib/time";
import type { Channel, Conversation } from "@/lib/types";
import { ChannelTag } from "./sales-ui";
import { Avatar, Badge, DataGate, EmptyState, ListSkeleton, Select, SplitView, Tabs, cn } from "./ui";

const TABS = {
  needs: { label: "Needs you", empty: "Nobody is waiting for you. Chats the AI hands over appear here." },
  drafts: { label: "Drafts", empty: "No drafts to check. Answers the AI writes appear here before they are sent." },
  all: { label: "All", empty: "No chats yet. New chats from Messenger, WhatsApp and Instagram appear here." },
} as const;
type Tab = keyof typeof TABS;

export function useInboxTab(): Tab {
  const tab = useSearchParams().get("tab");
  return tab && tab in TABS ? (tab as Tab) : "needs";
}

/** The open tab and channel filter, kept in the address so every link carries them. */
export function useInboxFilter() {
  const tab = useInboxTab();
  const asked = useSearchParams().get("channel");
  const channel = (Object.keys(CHANNEL_LABEL) as Channel[]).find((c) => c === asked) ?? null;
  return { tab, channel, query: inboxQuery(tab, channel), chatHref: (id: string) => `/inbox/${id}?${inboxQuery(tab, channel)}` };
}

const inboxQuery = (tab: string, channel: Channel | null) => `tab=${tab}${channel ? `&channel=${channel}` : ""}`;
export const inChannel = (conversations: Conversation[], channel: Channel | null) =>
  channel ? conversations.filter((c) => c.channel === channel) : conversations;

export const draftOf = (convo: Conversation) => convo.messages.find((m) => m.status === "draft");

export function chatsInTab(conversations: Conversation[], tab: Tab): Conversation[] {
  const longestWait = (a: Conversation, b: Conversation) => a.lastCustomerMessageAt.localeCompare(b.lastCustomerMessageAt);
  if (tab === "needs") return conversations.filter((c) => c.state === "needs_human").sort(longestWait);
  if (tab === "drafts") return conversations.filter(draftOf).sort(longestWait);
  return [...conversations].sort((a, b) => longestWait(b, a));
}

export function ConvoBadge({ convo }: { convo: Conversation }) {
  if (convo.state === "needs_human") return <Badge tone="waiting">Needs you</Badge>;
  if (draftOf(convo)) return <Badge tone="brand">AI draft</Badge>;
  if (convo.state === "human") return <Badge tone="closed">You are replying</Badge>;
  if (convo.state === "closed") return <Badge tone="closed">Closed</Badge>;
  return <Badge tone="good">AI is answering</Badge>;
}

function preview(convo: Conversation) {
  const message = convo.messages.filter((m) => m.author === "customer").at(-1);
  if (!message) return "";
  if (message.body) return message.body;
  if (message.media?.type === "voice") return `Voice: ${message.media.transcript}`;
  if (message.media?.type === "photo") return `Photo: ${message.media.description}`;
  return `Sent: ${message.attachments.join(", ").toLowerCase()}`;
}

export function InboxLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const { tab, channel, chatHref } = useInboxFilter();
  const router = useRouter();
  const list = (
    <>
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>
        <div className="w-44">
          <Select
            aria-label="Filter by channel"
            value={channel ?? ""}
            onChange={(e) => router.replace(`/inbox?${inboxQuery(tab, (e.target.value || null) as Channel | null)}`, { scroll: false })}
          >
            <option value="">All channels</option>
            {Object.entries(CHANNEL_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <DataGate what="your chats" skeleton={<ListSkeleton />}>
        {(data, now) => {
          const all = inChannel(data.conversations, channel);
          const chats = chatsInTab(all, tab);
          return (
            <>
              <Tabs
                label="Inbox"
                active={tab}
                items={Object.entries(TABS).map(([key, value]) => ({
                  id: key,
                  label: value.label,
                  href: `/inbox?${inboxQuery(key, channel)}`,
                  count: key === "all" ? undefined : chatsInTab(all, key as Tab).length,
                }))}
              />
              {chats.length ? (
                <ul className="flex flex-col gap-0.5 px-2 pb-3">
                  {chats.map((convo, index) => (
                    <li key={convo.id}>
                      <Link
                        href={chatHref(convo.id)}
                        aria-current={convo.id === id ? "page" : undefined}
                        className={cn(
                          "group/row flex items-start gap-3 rounded-xl p-3 transition duration-200 ease-out hover:translate-x-1 hover:bg-raised",
                          convo.id === id && "bg-raised",
                          !id && index === 0 && "lg:bg-raised",
                        )}
                      >
                        <Avatar name={convo.customerName} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="truncate font-semibold">{convo.customerName}</p>
                            <p className="shrink-0 text-sm text-muted tabular-nums">
                              {tab === "all"
                                ? formatWhen(convo.lastCustomerMessageAt, now)
                                : `Waiting ${formatWait(convo.lastCustomerMessageAt, now)}`}
                            </p>
                          </div>
                          <p className="truncate text-[0.9375rem] text-muted">{preview(convo)}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                            <ChannelTag channel={convo.channel} />
                            {tab !== "needs" && <ConvoBadge convo={convo} />}
                            {convo.handoverReason && <span className="text-waiting">{convo.handoverReason}</span>}
                            {convo.messages.some((m) => m.status === "failed") && <Badge tone="bad">Message not sent</Badge>}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState>{channel ? `No ${CHANNEL_LABEL[channel]} chats in this list. Choose All channels to see more.` : TABS[tab].empty}</EmptyState>
              )}
            </>
          );
        }}
      </DataGate>
    </>
  );
  return (
    <SplitView detailOpen={Boolean(id)} list={list} panel>
      {children}
    </SplitView>
  );
}
