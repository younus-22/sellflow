"use client";

import { Camera, MessageCircle, Phone } from "lucide-react";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { CHANNEL_LABEL, RISK_LABEL, STAGE_LABEL } from "@/lib/sales";
import type { Risk } from "@/lib/sales";
import type { Channel, ShipmentStage } from "@/lib/types";
import { Badge, cn } from "./ui";

type Tone = "waiting" | "good" | "bad" | "closed" | "brand";

export function useTab<T extends string>(tabs: readonly T[]): T {
  const tab = useSearchParams().get("tab");
  return tabs.find((t) => t === tab) ?? tabs[0];
}

export function SampleNote({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[70ch] text-[0.9375rem] text-muted">
      <span className="font-semibold text-waiting">Sample data.</span> {children}
    </p>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-2xl bg-surface p-4 shadow-card transition-shadow duration-300 hover:shadow-lift lg:p-6", className)}>{children}</section>;
}

const RISK_TONE: Record<Risk, Tone> = { new: "closed", reliable: "good", mixed: "waiting", risky: "bad" };
export const RiskBadge = ({ risk }: { risk: Risk }) => <Badge tone={RISK_TONE[risk]}>{RISK_LABEL[risk]}</Badge>;

const STAGE_TONE: Record<ShipmentStage, Tone> = { booked: "brand", picked_up: "brand", on_the_way: "waiting", delivered: "good", returned: "bad" };
export const StageBadge = ({ stage }: { stage: ShipmentStage }) => <Badge tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</Badge>;

const CHANNEL_STYLE = {
  messenger: [MessageCircle, "text-[light-dark(#0b62c4,#8cc2ff)]"],
  whatsapp: [Phone, "text-[light-dark(#12733d,#7fdca4)]"],
  instagram: [Camera, "text-[light-dark(#b0206a,#ff9fce)]"],
} as const;

export function ChannelTag({ channel }: { channel: Channel }) {
  const [Icon, color] = CHANNEL_STYLE[channel];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap", color)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {CHANNEL_LABEL[channel]}
    </span>
  );
}

/** A row of filter buttons, one of them on. */
export function Chips<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: [T, string][] }) {
  return (
    <div className="-m-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            "min-h-11 shrink-0 rounded-full px-4 font-medium whitespace-nowrap transition duration-200 ease-out hover:-translate-y-0.5",
            value === id ? "bg-ink text-surface" : "bg-surface text-muted shadow-card hover:text-ink",
          )}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Figures({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink">
      {children}
    </button>
  );
}
