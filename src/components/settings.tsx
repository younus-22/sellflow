"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import { saveShop, useData } from "@/lib/data";
import { formatHour } from "@/lib/time";
import type { ReplyMode, Shop } from "@/lib/types";
import { Badge, Button, DataGate, DetailSkeleton, Dialog, EmptyState, Field, Input, PageBody, Textarea, buttonClass, cn } from "./ui";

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

function PageStatusSection({ shop }: { shop: Shop }) {
  const status = {
    connected: <Badge tone="good">Connected</Badge>,
    reconnect: <Badge tone="bad">Reconnect needed</Badge>,
    not_connected: <Badge tone="closed">Not connected</Badge>,
  }[shop.pageStatus];
  return (
    <Setting title="Facebook Page" action={status}>
      <p className="font-medium">{shop.pageName}</p>
      <p className="text-[0.9375rem] text-muted">Sample status. Your Page is not connected to this build.</p>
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
