"use client";

import { ChevronDown, Moon, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { appendMessage, notify, toggleFollowUpReason, updateFollowUp } from "@/lib/data";
import { CHANNEL_LABEL, FOLLOW_UP, dueFollowUps, followUpMessage, reachFor } from "@/lib/sales";
import { formatWhen, formatWhenInline, isShopOpen } from "@/lib/time";
import type { Conversation, FollowUp, FollowUpOutcome, FollowUpReason } from "@/lib/types";
import { Card, ChannelTag, SampleNote, useTab } from "./sales-ui";
import { Avatar, Badge, Button, DataGate, EmptyState, Field, Input, ListSkeleton, PageBody, Section, Switch, Tabs, Textarea, buttonClass } from "./ui";

const TABS = ["today", "later", "done"] as const;
const DAY = 24 * 60 * 60 * 1000;
const OUTCOME: Record<FollowUpOutcome, ["good" | "brand" | "closed", string]> = {
  ordered: ["good", "Ordered"],
  done: ["brand", "Done"],
  not_interested: ["closed", "Not interested"],
};

function delayText(ms: number) {
  const hours = ms / 3_600_000;
  if (!hours) return "Right away";
  return hours < 24 ? `After ${hours} ${hours === 1 ? "hour" : "hours"}` : `After ${hours / 24} ${hours === 24 ? "day" : "days"}`;
}

export function FollowUpsPage() {
  const tab = useTab(TABS);
  return (
    <PageBody title="Follow-ups">
      <DataGate what="your follow-ups" skeleton={<ListSkeleton />}>
        {(data, now) => {
          const { shop, followUps } = data;
          const lists = {
            today: dueFollowUps(data, now),
            later: followUps
              .filter((f) => !f.outcome && !shop.followUpReasonsOff.includes(f.reason) && new Date(f.dueAt).getTime() > now)
              .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
            done: followUps.filter((f) => f.outcome),
          };
          const empty = {
            today: "All caught up. New follow-ups appear here when they are due.",
            later: "Nothing planned for later. Choose Remind tomorrow on a follow-up to plan one.",
            done: "Follow-ups you finish are kept here.",
          };
          return (
            <>
              <SampleNote>Messages stay inside this preview. Your team always sends follow-ups, never the AI.</SampleNote>
              {!isShopOpen(now, shop.openTime, shop.closeTime) && (
                <p className="flex items-center gap-2.5 rounded-xl bg-primary-tint px-4 py-3 text-[0.9375rem] text-accent">
                  <Moon className="size-4 shrink-0" aria-hidden />
                  The shop is closed now. Wait until opening time before you contact customers.
                </p>
              )}
              <Tabs
                flush
                label="Follow-ups"
                active={tab}
                items={[
                  { id: "today", label: "To do", href: "/follow-ups?tab=today", count: lists.today.length },
                  { id: "later", label: "Later", href: "/follow-ups?tab=later", count: lists.later.length },
                  { id: "done", label: "Finished", href: "/follow-ups?tab=done" },
                ]}
              />
              {lists[tab].length ? (
                <Card className="overflow-hidden p-0!">
                  <ul className="divide-y divide-line">
                    {lists[tab].map((f, index) => (
                      <li key={`${tab}-${f.id}`}>
                        <FollowUpItem
                          item={f}
                          convo={data.conversations.find((c) => c.id === f.conversationId)}
                          now={now}
                          startOpen={tab === "today" && index === 0}
                        />
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : (
                <EmptyState>{empty[tab]}</EmptyState>
              )}

              <Section title="Reasons to follow up">
                <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                  {(Object.keys(FOLLOW_UP) as FollowUpReason[]).map((reason) => (
                    <li key={reason}>
                      <Switch label={FOLLOW_UP[reason].label} checked={!shop.followUpReasonsOff.includes(reason)} onChange={(on) => toggleFollowUpReason(reason, on)} />
                      <p className="pl-15 text-sm text-muted">{delayText(FOLLOW_UP[reason].delay)}</p>
                    </li>
                  ))}
                </ul>
              </Section>
            </>
          );
        }}
      </DataGate>
    </PageBody>
  );
}

function FollowUpItem({ item, convo, now, startOpen }: { item: FollowUp; convo?: Conversation; now: number; startOpen: boolean }) {
  const [open] = useState(startOpen);
  const reach = reachFor(convo, item.phone, now);
  // A follow-up already in the chat since this one was due counts as sent.
  const earlier = convo?.messages.findLast((m) => m.kind === "follow_up" && m.sentAt >= item.dueAt);
  const [text, setText] = useState(() => earlier?.body ?? followUpMessage(item));
  const [note, setNote] = useState(item.note);
  const [sent, setSent] = useState(Boolean(earlier));
  const due = new Date(item.dueAt).getTime() <= now;

  function finish(outcome: FollowUpOutcome) {
    updateFollowUp(item.id, { outcome, note: note.trim() });
    notify(`${item.customerName}: ${OUTCOME[outcome][1].toLowerCase()}`);
  }

  return (
    <details className="group" open={open}>
      <summary className="flex list-none items-start gap-3 px-4 py-4 transition-colors hover:bg-raised lg:px-6">
        <Avatar name={item.customerName} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="font-semibold">{item.customerName}</span>
            {convo && <ChannelTag channel={convo.channel} />}
          </span>
          <span className="block text-[0.9375rem] font-medium text-accent">{FOLLOW_UP[item.reason].label}</span>
          <span className="block text-[0.9375rem] text-muted">{item.detail}</span>
          {item.outcome && (
            <span className="mt-1.5 block sm:hidden">
              <Badge tone={OUTCOME[item.outcome][0]}>{OUTCOME[item.outcome][1]}</Badge>
            </span>
          )}
        </span>
        <span className="hidden shrink-0 text-sm text-muted sm:block">
          {item.outcome ? <Badge tone={OUTCOME[item.outcome][0]}>{OUTCOME[item.outcome][1]}</Badge> : formatWhen(item.dueAt, now)}
        </span>
        <ChevronDown className="mt-0.5 size-5 shrink-0 text-muted transition group-open:rotate-180" aria-hidden />
      </summary>

      <div className="flex flex-col gap-4 px-4 pt-1 pb-5 sm:pl-17 lg:pr-6 lg:pl-19">
        {!item.outcome && <p className="text-sm text-muted sm:hidden">Due {formatWhenInline(item.dueAt, now)}</p>}

        {!item.outcome && due && (reach === "chat" || reach === "template") && (
          <div className="flex flex-col gap-3">
            <Field
              label={reach === "template" ? "Approved WhatsApp message" : `Message on ${CHANNEL_LABEL[convo!.channel]}`}
              hint={reach === "template" ? "More than 24 hours have passed, so only this approved text can be sent." : undefined}
            >
              {(p) => <Textarea {...p} rows={3} value={text} readOnly={reach === "template" || sent} maxLength={1000} onChange={(e) => setText(e.target.value)} />}
            </Field>
            {sent ? (
              <p className="font-medium text-good">Message sent.</p>
            ) : (
              <Button
                variant="primary"
                className="self-start"
                disabled={!text.trim()}
                onClick={async () => {
                  await appendMessage(convo!.id, text.trim(), "follow_up");
                  setSent(true);
                  notify("Follow-up sent");
                }}
              >
                Send message
              </Button>
            )}
          </div>
        )}
        {!item.outcome && reach === "call" && (
          <p className="text-[0.9375rem] text-muted">{convo ? `Reply time on ${CHANNEL_LABEL[convo.channel]} has ended. ` : ""}Call {item.phone}.</p>
        )}
        {!item.outcome && reach === "none" && <p className="text-[0.9375rem] text-muted">Reply time has ended and no phone number is saved.</p>}

        {(item.phone || convo) && (
        <div className="flex flex-wrap items-center gap-3">
          {item.phone && (
            <a href={`tel:${item.phone}`} className={buttonClass(reach === "call" && due && !item.outcome ? "primary" : "secondary")}>
              <Phone className="size-4" aria-hidden />
              Call
            </a>
          )}
          {convo && (
            <Link href={`/inbox/${convo.id}?tab=all`} className={buttonClass("ghost", item.phone ? undefined : "-ml-3")}>
              Open the chat
            </Link>
          )}
        </div>
        )}

        {item.outcome ? (
          <>
            {item.note && <p>Note: {item.note}</p>}
            <Button className="self-start" onClick={() => updateFollowUp(item.id, { outcome: null, dueAt: new Date(Math.min(now, new Date(item.dueAt).getTime())).toISOString() })}>
              Move back to To do
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <Field label="Note for your team">{(p) => <Input {...p} value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} />}</Field>
            <div className="flex flex-wrap gap-2">
              {due ? (
                <>
                  <Button onClick={() => finish("ordered")}>Ordered</Button>
                  <Button onClick={() => finish("done")}>Mark done</Button>
                  <Button
                    onClick={() => {
                      updateFollowUp(item.id, { note: note.trim(), dueAt: new Date(Date.now() + DAY).toISOString() });
                      notify("Moved to tomorrow");
                    }}
                  >
                    Remind tomorrow
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => {
                    updateFollowUp(item.id, { note: note.trim(), dueAt: new Date(now).toISOString() });
                    notify("Moved to To do");
                  }}
                >
                  Do it now
                </Button>
              )}
              <Button variant="ghost" onClick={() => finish("not_interested")}>
                Not interested
              </Button>
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
