"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { saveShop, useData } from "@/lib/data";
import { money, normalizePhone } from "@/lib/orders";
import { CHANNEL_LABEL, wholeNumber } from "@/lib/sales";
import { formatHour } from "@/lib/time";
import type { AdvanceRule, Channel, ChannelStatus, ReplyMode, Shop, Wallet } from "@/lib/types";
import { ChannelTag } from "./sales-ui";
import { Badge, Button, DataGate, DetailSkeleton, Dialog, EmptyState, Field, Input, PageBody, Select, Textarea, buttonClass, cn } from "./ui";

export function SettingsPage() {
  const { role } = useData();
  return (
    <PageBody title="Settings">
      <DataGate what="your settings" skeleton={<DetailSkeleton />}>
        {(data) =>
          role === "owner" ? (
            <div className="divide-y divide-line rounded-2xl bg-surface shadow-card">
              <ReplyModeSection shop={data.shop} />
              <HoursSection shop={data.shop} />
              <DeliverySection shop={data.shop} />
              <AdvanceSection shop={data.shop} />
              <PoliciesSection shop={data.shop} />
              <PageStatusSection shop={data.shop} />
              <UsageSection shop={data.shop} />
            </div>
          ) : (
            <EmptyState
              action={
                <Link href="/orders" className={buttonClass()}>
                  Back to orders
                </Link>
              }
            >
              Only the shop owner can open Settings. Ask the owner if something needs to change.
            </EmptyState>
          )
        }
      </DataGate>
    </PageBody>
  );
}

/** One setting: its name on the left and its controls on the right. Phones stack them. */
function Setting({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-3 p-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10 lg:p-7">
      <div className="flex items-start justify-between gap-3 lg:flex-col lg:justify-start">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      <div>{children}</div>
    </section>
  );
}

function SaveRow({ changed, valid = true, onSave }: { changed: boolean; valid?: boolean; onSave: () => unknown }) {
  return (
    <div className="mt-4 flex justify-end">
      <Button variant="primary" disabled={!changed || !valid} onClick={onSave}>
        Save
      </Button>
    </div>
  );
}

function ReplyModeSection({ shop }: { shop: Shop }) {
  const [mode, setMode] = useState<ReplyMode>(shop.mode);
  const [asking, setAsking] = useState(false);
  const night = `${formatHour(shop.closeTime)} to ${formatHour(shop.openTime)}`;
  const options: [ReplyMode, string, string][] = [
    ["off", "AI off", "Messages are saved and shown. The AI writes nothing."],
    ["suggest", "Drafts only", "The AI writes a draft. A person checks it and sends it."],
    ["auto_when_closed", "Night replies", `The AI replies by itself from ${night}. During opening hours it only writes drafts.`],
  ];
  return (
    <Setting title="Reply mode">
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Reply mode</legend>
        {options.map(([value, label, help]) => (
          <label
            key={value}
            className={cn("flex items-start gap-3 rounded-xl border p-3.5 transition-colors duration-200", mode === value ? "border-primary bg-primary-tint" : "border-line hover:border-edge hover:bg-raised")}
          >
            <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} className="mt-1 size-4 shrink-0 accent-primary" />
            <span>
              <span className="block font-medium">{label}</span>
              <span className="block text-[0.9375rem] text-muted">{help}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <SaveRow changed={mode !== shop.mode} onSave={() => (mode === "auto_when_closed" ? setAsking(true) : saveShop({ mode }))} />

      <Dialog open={asking} onClose={() => setAsking(false)} title="Turn on night replies?">
        <p>
          From {night}, the AI will message customers <strong>without a person checking first</strong>. You can turn this off at any time.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button onClick={() => setAsking(false)}>Not now</Button>
          <Button
            variant="primary"
            onClick={async () => {
              await saveShop({ mode });
              setAsking(false);
            }}
          >
            Turn on
          </Button>
        </div>
      </Dialog>
    </Setting>
  );
}

function HoursSection({ shop }: { shop: Shop }) {
  const [openTime, setOpen] = useState(shop.openTime);
  const [closeTime, setClose] = useState(shop.closeTime);
  return (
    <Setting title="Opening hours">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Opens">{(props) => <Input {...props} type="time" value={openTime} onChange={(e) => setOpen(e.target.value)} />}</Field>
        <Field label="Closes">{(props) => <Input {...props} type="time" value={closeTime} onChange={(e) => setClose(e.target.value)} />}</Field>
      </div>
      <p className="mt-2 text-sm text-muted">Bangladesh time, every day.</p>
      <SaveRow
        changed={openTime !== shop.openTime || closeTime !== shop.closeTime}
        valid={Boolean(openTime && closeTime)}
        onSave={() => saveShop({ openTime, closeTime })}
      />
    </Setting>
  );
}

function DeliverySection({ shop }: { shop: Shop }) {
  const [inside, setInside] = useState(String(shop.deliveryInsideDhaka));
  const [outside, setOutside] = useState(String(shop.deliveryOutsideDhaka));
  const check = (value: string) => (/^\d+$/.test(value) ? null : "Enter a whole number.");
  return (
    <Setting title="Delivery charges">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Inside Dhaka (৳)" error={check(inside)}>
          {(props) => <Input {...props} inputMode="numeric" value={inside} onChange={(e) => setInside(e.target.value)} />}
        </Field>
        <Field label="Outside Dhaka (৳)" error={check(outside)}>
          {(props) => <Input {...props} inputMode="numeric" value={outside} onChange={(e) => setOutside(e.target.value)} />}
        </Field>
      </div>
      <SaveRow
        changed={inside !== String(shop.deliveryInsideDhaka) || outside !== String(shop.deliveryOutsideDhaka)}
        valid={!check(inside) && !check(outside)}
        onSave={() => saveShop({ deliveryInsideDhaka: Number(inside), deliveryOutsideDhaka: Number(outside) })}
      />
    </Setting>
  );
}

function PoliciesSection({ shop }: { shop: Shop }) {
  const [policies, setPolicies] = useState(shop.policies);
  return (
    <Setting title="Shop policies">
      <Field label="Returns, exchanges and payment" hint="The AI answers policy questions only from this text.">
        {(props) => <Textarea {...props} rows={5} value={policies} onChange={(e) => setPolicies(e.target.value)} />}
      </Field>
      <SaveRow changed={policies !== shop.policies} onSave={() => saveShop({ policies })} />
    </Setting>
  );
}

type RuleDraft = { kind: AdvanceRule["kind"]; amount: string };
const toDraft = (rule: AdvanceRule): RuleDraft => ({ kind: rule.kind, amount: rule.amount ? String(rule.amount) : "" });
const ruleError = (rule: RuleDraft) => (rule.kind === "fixed" && !wholeNumber(rule.amount) ? "Enter a whole number above 0." : null);
const toRule = (rule: RuleDraft, saved: AdvanceRule): AdvanceRule => ({ kind: rule.kind, amount: wholeNumber(rule.amount) ?? saved.amount });

function AdvanceFields({ label, charge, rule, onChange }: { label: string; charge: number; rule: RuleDraft; onChange: (rule: RuleDraft) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={label}>
        {(p) => (
          <Select {...p} value={rule.kind} onChange={(e) => onChange({ ...rule, kind: e.target.value as AdvanceRule["kind"] })}>
            <option value="none">No advance</option>
            <option value="delivery">Delivery charge ({money(charge)})</option>
            <option value="fixed">Fixed amount</option>
          </Select>
        )}
      </Field>
      {rule.kind === "fixed" && (
        <Field label={`${label} amount (৳)`} error={ruleError(rule)}>
          {(p) => <Input {...p} inputMode="numeric" value={rule.amount} onChange={(e) => onChange({ ...rule, amount: e.target.value })} />}
        </Field>
      )}
    </div>
  );
}

function AdvanceSection({ shop }: { shop: Shop }) {
  const box = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState(toDraft(shop.advanceInsideDhaka));
  const [outside, setOutside] = useState(toDraft(shop.advanceOutsideDhaka));
  const [wallet, setWallet] = useState(shop.advanceWallet);
  const [number, setNumber] = useState(shop.advanceNumber);

  // The content loads after the page, so a link to #advance has to scroll here.
  useEffect(() => {
    if (window.location.hash !== "#advance") return;
    const frame = requestAnimationFrame(() => box.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, []);

  const advanceNumber = normalizePhone(number);
  const advanceInsideDhaka = toRule(inside, shop.advanceInsideDhaka);
  const advanceOutsideDhaka = toRule(outside, shop.advanceOutsideDhaka);
  const same = (a: AdvanceRule, b: AdvanceRule) => a.kind === b.kind && (a.kind !== "fixed" || a.amount === b.amount);

  return (
    <Setting title="Advance payments">
      <div ref={box} id="advance" className="flex scroll-mt-32 flex-col gap-3">
        <AdvanceFields label="Inside Dhaka" charge={shop.deliveryInsideDhaka} rule={inside} onChange={setInside} />
        <AdvanceFields label="Outside Dhaka" charge={shop.deliveryOutsideDhaka} rule={outside} onChange={setOutside} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customers pay with">
            {(p) => (
              <Select {...p} value={wallet} onChange={(e) => setWallet(e.target.value as Wallet)}>
                {["bKash", "Nagad", "Rocket"].map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Your number" error={advanceNumber ? null : "Enter a mobile number like 01712345678."}>
            {(p) => <Input {...p} inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} />}
          </Field>
        </div>
        <p className="text-sm text-muted">Customers pay you directly. Your team checks each payment on the order.</p>
      </div>
      <SaveRow
        changed={!same(advanceInsideDhaka, shop.advanceInsideDhaka) || !same(advanceOutsideDhaka, shop.advanceOutsideDhaka) || wallet !== shop.advanceWallet || advanceNumber !== shop.advanceNumber}
        valid={Boolean(advanceNumber) && !ruleError(inside) && !ruleError(outside)}
        onSave={async () => {
          if (!advanceNumber) return;
          await saveShop({ advanceInsideDhaka, advanceOutsideDhaka, advanceWallet: wallet, advanceNumber });
          setNumber(advanceNumber);
        }}
      />
    </Setting>
  );
}

const STATUS: Record<ChannelStatus, ReactNode> = {
  connected: <Badge tone="good">Connected</Badge>,
  reconnect: <Badge tone="bad">Reconnect needed</Badge>,
  not_connected: <Badge tone="closed">Not connected</Badge>,
};

function PageStatusSection({ shop }: { shop: Shop }) {
  const [leaving, setLeaving] = useState<"whatsapp" | "instagram" | null>(null);
  const toggle = (key: "whatsapp" | "instagram", status: ChannelStatus) => saveShop({ [key]: { ...shop[key], status } });
  const row = (channel: Channel, name: string, status: ChannelStatus, action?: ReactNode) => (
    <li className="flex min-h-20 flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
      <div>
        <ChannelTag channel={channel} />
        <p className="font-medium">{name}</p>
      </div>
      <div className="flex items-center gap-3">
        {STATUS[status]}
        {action}
      </div>
    </li>
  );
  return (
    <Setting title="Channels">
      <ul className="divide-y divide-line border-b border-line">
        {row("messenger", shop.pageName, shop.pageStatus)}
        {(["whatsapp", "instagram"] as const).map((key) => {
          const { handle, status } = shop[key];
          return (
            <Fragment key={key}>
              {row(
                key,
                handle,
                status,
                status === "connected" ? (
                  <Button aria-label={`Disconnect ${CHANNEL_LABEL[key]}`} onClick={() => setLeaving(key)}>
                    Disconnect
                  </Button>
                ) : (
                  <Button variant="primary" aria-label={`Connect ${CHANNEL_LABEL[key]}`} onClick={() => toggle(key, "connected")}>
                    {status === "reconnect" ? "Reconnect" : "Connect"}
                  </Button>
                ),
              )}
            </Fragment>
          );
        })}
      </ul>
      <p className="mt-3 text-[0.9375rem] text-muted">Sample status. No real accounts are connected to this build.</p>
      <Dialog open={Boolean(leaving)} onClose={() => setLeaving(null)} title={`Disconnect ${leaving ? CHANNEL_LABEL[leaving] : ""}?`}>
        <p className="text-muted">New messages from this channel will stop coming in. Chats you already have stay in the inbox.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button onClick={() => setLeaving(null)}>Keep connected</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (leaving) await toggle(leaving, "not_connected");
              setLeaving(null);
            }}
          >
            Disconnect
          </Button>
        </div>
      </Dialog>
    </Setting>
  );
}

function UsageSection({ shop }: { shop: Shop }) {
  return (
    <Setting title="This month's AI replies">
      <p className="tabular-nums">
        <strong className="font-semibold">{shop.repliesUsed.toLocaleString("en-US")}</strong> of {shop.monthlyReplyLimit.toLocaleString("en-US")} used
      </p>
      <progress
        aria-label="AI replies used"
        value={shop.repliesUsed}
        max={shop.monthlyReplyLimit}
        className="mt-2 h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-primary"
      />
      <p className="mt-2 text-sm text-muted">At the limit, the AI stops and customers get the handover message.</p>
    </Setting>
  );
}
