"use client";

import { ArrowLeft, ChevronRight, EllipsisVertical, Paperclip, Phone } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { deleteCustomer, discardDraft, resumeAi, retryMessage, sendDraft, sendMessage, takeOver, useData } from "@/lib/data";
import { money, orderTotal } from "@/lib/orders";
import { REPLY_WINDOW, formatWhenInline } from "@/lib/time";
import type { Conversation, Message, Order, Workspace } from "@/lib/types";
import { ConvoBadge, chatsInTab, draftOf, useInboxTab } from "./inbox-list";
import { Avatar, Button, DataGate, DetailSkeleton, Dialog, EmptyState, OrderBadge, Textarea, buttonClass, cn } from "./ui";

const LIMIT = 2000;
const AUTHOR = { customer: "Customer", ai: "AI", system: "System", moderator: "Moderator" } as const;

// Unsent text per chat, so moving to another page never loses it.
const unsent = new Map<string, string>();

export function ChatPane() {
  const { id } = useParams<{ id?: string }>();
  const tab = useInboxTab();
  return (
    <DataGate what="this chat" skeleton={<DetailSkeleton />}>
      {(data, now) => {
        const convo = id ? data.conversations.find((c) => c.id === id) : chatsInTab(data.conversations, tab)[0];
        if (convo) return <Chat key={convo.id} convo={convo} data={data} now={now} />;
        return id ? (
          <EmptyState
            action={
              <Link href="/inbox" className={buttonClass()}>
                Back to inbox
              </Link>
            }
          >
            This chat does not exist, or its customer data was deleted.
          </EmptyState>
        ) : (
          <EmptyState>Choose a chat from the list to read it.</EmptyState>
        );
      }}
    </DataGate>
  );
}

function Chat({ convo, data, now }: { convo: Conversation; data: Workspace; now: number }) {
  const router = useRouter();
  const tab = useInboxTab();
  const { role } = useData();
  const { id } = useParams<{ id?: string }>();
  const [deleting, setDeleting] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const draft = draftOf(convo);
  const messages = convo.messages.filter((m) => m.status !== "draft");
  const orders = data.orders.filter((o) => o.conversationId === convo.id);
  const order = orders.find((o) => o.status !== "rejected" && o.status !== "cancelled");
  const phone = orders[0]?.phone;
  const deadline = new Date(convo.lastCustomerMessageAt).getTime() + REPLY_WINDOW;

  // Open at the newest message, and follow new ones. The 5 second refresh does not scroll.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Keep this chat open even when an action moves it out of the current list.
  const pin = () => {
    if (!id) router.replace(`/inbox/${convo.id}?tab=${tab}`, { scroll: false });
  };

  return (
    <>
      <div className="sticky top-14 z-10 border-b border-line bg-surface lg:top-0">
        <div className="flex min-h-16 items-center gap-2 px-4 lg:px-6">
          <Link href={`/inbox?tab=${tab}`} aria-label="Back to inbox" className="-ml-3 grid size-11 shrink-0 place-items-center lg:hidden">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <span className="mr-1 hidden lg:block">
            <Avatar name={convo.customerName} />
          </span>
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{convo.customerName}</h2>
          <ConvoBadge convo={convo} />
          {role === "owner" && (
            <details className="relative -mr-3">
              <summary aria-label="Chat menu" className="grid size-11 list-none place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
                <EllipsisVertical className="size-5" aria-hidden />
              </summary>
              <div className="absolute top-full right-0 rounded-xl bg-surface p-1.5 shadow-float">
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 text-left whitespace-nowrap text-bad hover:bg-raised"
                  onClick={(event) => {
                    event.currentTarget.closest("details")?.removeAttribute("open");
                    setDeleting(true);
                  }}
                >
                  Delete customer data
                </button>
              </div>
            </details>
          )}
        </div>
        {convo.handoverReason && (
          <p className="bg-waiting-tint px-4 py-2 text-[0.9375rem] text-waiting lg:px-6">Reason: {convo.handoverReason}</p>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4 lg:p-6">
        {order && <OrderCard order={order} />}
        <ol className="flex flex-col gap-4">
          {messages.map((message) => (
            <Bubble key={message.id} message={message} convoId={convo.id} now={now} />
          ))}
        </ol>
        <div ref={end} className="scroll-mb-80" />
      </div>

      <div className="sticky bottom-0 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-6">
        <div className="mx-auto max-w-3xl">
          {now >= deadline ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Reply time has ended</p>
                <p className="text-[0.9375rem] text-muted">
                  {phone ? `Facebook allows replies for 24 hours. Call ${phone} instead.` : "Facebook allows replies for 24 hours. No phone number is saved."}
                </p>
              </div>
              {phone && (
                <a href={`tel:${phone}`} className={buttonClass("primary")}>
                  <Phone className="size-4" aria-hidden />
                  Call
                </a>
              )}
            </div>
          ) : (
            <Composer key={draft?.id ?? "reply"} convo={convo} draft={draft} onAct={pin} />
          )}
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            {convo.state === "ai" || convo.state === "closed" ? (
              <Button
                onClick={() => {
                  pin();
                  takeOver(convo.id);
                }}
              >
                Take over
              </Button>
            ) : (
              <Button
                onClick={() => {
                  pin();
                  resumeAi(convo.id);
                }}
              >
                Let AI continue
              </Button>
            )}
            {now < deadline && (
              <p className="text-right text-sm text-balance text-muted">
                Reply until {formatWhenInline(deadline, now)}
              </p>
            )}
          </div>
        </div>
      </div>

      <Dialog open={deleting} onClose={() => setDeleting(false)} title="Delete customer data?">
        <p className="text-muted">
          This deletes the chat with {convo.customerName} and {orders.length === 1 ? "1 order" : `${orders.length} orders`}. You cannot undo it.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button onClick={() => setDeleting(false)}>Keep data</Button>
          <Button
            variant="danger"
            onClick={async () => {
              await deleteCustomer(convo.id);
              router.replace(`/inbox?tab=${tab}`);
            }}
          >
            Delete data
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <Link href={`/orders/${order.id}`} className="group/card flex min-h-14 items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-raised">
      <span className="flex-1">
        <span className="font-semibold">Order #{order.orderNo}</span>
        <span className="ml-2 text-muted tabular-nums">{money(orderTotal(order))}</span>
      </span>
      <OrderBadge status={order.status} />
      <ChevronRight className="size-5 text-muted transition duration-200 group-hover/card:translate-x-1" aria-hidden />
    </Link>
  );
}

function Bubble({ message, convoId, now }: { message: Message; convoId: string; now: number }) {
  const mine = message.author !== "customer";
  const failed = message.status === "failed";
  return (
    <li className={cn("flex max-w-[85%] flex-col gap-1", mine ? "items-end self-end" : "items-start self-start")}>
      <div
        className={cn(
          "rounded-2xl px-3.5 py-2.5 leading-relaxed wrap-anywhere whitespace-pre-wrap",
          mine ? "rounded-br-md" : "rounded-bl-md bg-raised",
          mine && !failed && (message.author === "moderator" ? "bg-ink text-surface" : "bg-primary-tint"),
          failed && "border border-bad/35 bg-bad-tint",
        )}
      >
        {message.attachments.map((type) => (
          <span key={type} className="flex items-center gap-2 text-muted">
            <Paperclip className="size-4" aria-hidden />
            {type} (open it in Messenger)
          </span>
        ))}
        {message.body}
      </div>
      <p className="px-1 text-sm text-muted">
        <span className="font-medium text-ink">{AUTHOR[message.author]}</span>, {formatWhenInline(message.sentAt, now)}
        {message.status === "sending" && ", sending"}
        {message.status === "sent" && ", sent"}
        {failed && <span className="text-bad">, not sent</span>}
      </p>
      {failed && (
        <div className="flex flex-wrap items-center justify-end gap-x-3 px-1">
          <p className="text-sm text-bad">{message.error}</p>
          <Button onClick={() => retryMessage(convoId, message.id)}>Retry</Button>
        </div>
      )}
    </li>
  );
}

function Composer({ convo, draft, onAct }: { convo: Conversation; draft?: Message; onAct: () => void }) {
  const id = useId();
  const key = draft?.id ?? convo.id;
  const [text, setText] = useState(() => unsent.get(key) ?? draft?.body ?? "");
  const tooLong = text.length >= LIMIT;

  function change(value: string) {
    unsent.set(key, value);
    setText(value);
  }

  async function send() {
    onAct();
    unsent.delete(key);
    const body = text.trim();
    if (draft) return sendDraft(convo.id, draft.id, body);
    setText("");
    return sendMessage(convo.id, body);
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {draft ? "AI draft. Change the text if you need to." : "Your reply"}
      </label>
      <Textarea
        id={id}
        rows={draft ? 4 : 2}
        className="max-h-60"
        value={text}
        onChange={(event) => change(event.target.value)}
        aria-invalid={tooLong || undefined}
        aria-describedby={text.length > LIMIT - 200 ? `${id}-length` : undefined}
      />
      {text.length > LIMIT - 200 && (
        <p id={`${id}-length`} className={cn("mt-1 text-sm", tooLong ? "text-bad" : "text-muted")}>
          {text.length.toLocaleString("en-US")} characters. A message must have fewer than 2,000.
        </p>
      )}
      <div className="mt-2 flex justify-end gap-3">
        {draft && (
          <Button
            onClick={() => {
              onAct();
              unsent.delete(key);
              discardDraft(convo.id, draft.id);
            }}
          >
            Discard
          </Button>
        )}
        <Button variant="primary" className="min-w-28" disabled={!text.trim() || tooLong} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}
