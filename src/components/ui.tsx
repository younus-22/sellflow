"use client";

import { LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { retryLoad, useData } from "@/lib/data";
import type { OrderStatus, StockState, Workspace } from "@/lib/types";
import { STOCK_LABEL } from "@/lib/orders";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

// Buttons ------------------------------------------------------------------

type Variant = "primary" | "secondary" | "danger" | "ghost";

const BUTTON: Record<Variant, string> = {
  primary: "relative overflow-hidden bg-primary text-on-primary hover:bg-primary-hover not-disabled:hover:shadow-lift before:absolute before:inset-y-0 before:-left-1/2 before:w-1/4 before:-skew-x-12 before:bg-white/35 not-disabled:hover:before:left-[125%] not-disabled:hover:before:transition-[left] before:duration-700 before:ease-out",
  secondary: "border border-edge bg-surface text-ink hover:bg-raised not-disabled:hover:shadow-lift",
  danger: "border border-bad/35 bg-surface text-bad hover:bg-bad-tint not-disabled:hover:shadow-lift",
  ghost: "text-accent hover:bg-primary-tint",
};

export function buttonClass(variant: Variant = "secondary", className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold whitespace-nowrap transition duration-200 ease-out",
    "not-disabled:hover:-translate-y-0.5 not-disabled:active:translate-y-0 not-disabled:active:scale-[0.98] [&_svg]:transition [&_svg]:duration-200 hover:[&_svg]:scale-115",
    "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-raised disabled:text-muted",
    BUTTON[variant],
    className,
  );
}

export function Button({
  variant,
  className,
  onClick,
  children,
  disabled,
  type = "button",
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  variant?: Variant;
  onClick?: () => unknown;
}) {
  const [busy, setBusy] = useState(false);
  async function run() {
    const result = onClick?.();
    if (!(result instanceof Promise)) return;
    setBusy(true);
    try {
      await result;
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type={type} className={buttonClass(variant, className)} onClick={run} disabled={disabled || busy} aria-busy={busy} {...rest}>
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

// Form controls ------------------------------------------------------------

const CONTROL =
  "w-full min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base text-ink transition-colors placeholder:text-muted hover:border-muted aria-invalid:border-bad";

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  className?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={`${id}-note`} className={cn("text-sm", error ? "text-bad" : "text-muted")}>
          {note}
        </p>
      )}
    </div>
  );
}

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <input className={cn(CONTROL, className)} {...props} />
);
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea className={cn(CONTROL, "resize-y leading-relaxed", className)} {...props} />
);
export const Select = ({ className, ...props }: ComponentProps<"select">) => (
  <select className={cn(CONTROL, className)} {...props} />
);

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-11 items-center gap-3 text-left font-medium"
    >
      <span className={cn("flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors", checked ? "border-primary-strong bg-primary" : "border-control bg-control")}>
        <span className={cn("size-5 rounded-full bg-white shadow-card transition-transform", checked && "translate-x-5")} />
      </span>
      {label}
    </button>
  );
}

// Labels -------------------------------------------------------------------

type Tone = "waiting" | "good" | "bad" | "closed" | "brand";
const TONE: Record<Tone, string> = {
  waiting: "bg-waiting-tint text-waiting",
  good: "bg-good-tint text-good",
  bad: "bg-bad-tint text-bad",
  closed: "bg-closed-tint text-closed",
  brand: "bg-primary-tint text-accent",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap", TONE[tone])}>
      {children}
    </span>
  );
}

const ORDER_STATUS: Record<OrderStatus, [Tone, string]> = {
  collecting: ["closed", "Collecting details"],
  awaiting_customer: ["waiting", "Waiting for customer"],
  pending_review: ["waiting", "To review"],
  confirmed: ["good", "Confirmed"],
  rejected: ["bad", "Rejected"],
  cancelled: ["closed", "Cancelled"],
};
export function OrderBadge({ status }: { status: OrderStatus }) {
  const [tone, label] = ORDER_STATUS[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const STOCK_TONE: Record<StockState, Tone> = { in_stock: "good", preorder: "waiting", out_of_stock: "bad" };
export function StockBadge({ stock }: { stock: StockState }) {
  return <Badge tone={STOCK_TONE[stock]}>{STOCK_LABEL[stock]}</Badge>;
}

const AVATAR = [
  "bg-[light-dark(#ffe3c7,#4a2b12)] text-[light-dark(#8a3a00,#ffc48f)]",
  "bg-[light-dark(#dcebff,#1c3354)] text-[light-dark(#1d4b8f,#a9cdff)]",
  "bg-[light-dark(#dcf5e6,#173a27)] text-[light-dark(#11603a,#93e0b3)]",
  "bg-[light-dark(#ece4ff,#35275a)] text-[light-dark(#55349a,#cbb8ff)]",
  "bg-[light-dark(#ffe0e6,#4c1f2e)] text-[light-dark(#98234a,#ffb3c5)]",
];
/** Initials in a colour that stays the same for each customer. */
export function Avatar({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]);
  const sum = Array.from(name).reduce((total, letter) => total + letter.codePointAt(0)!, 0);
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold uppercase transition duration-200 ease-out group-hover/row:scale-110", AVATAR[sum % AVATAR.length])}>
      {letters.join("")}
    </span>
  );
}

// Tabs ---------------------------------------------------------------------

export function Tabs({ label, items, active, flush }: { label: string; active: string; flush?: boolean; items: { id: string; label: string; href: string; count?: number }[] }) {
  return (
    <nav aria-label={label} className={cn("flex gap-1 overflow-x-auto rounded-xl p-1 [scrollbar-width:none]", flush ? "bg-ink/6" : "m-4 bg-raised")}>
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          replace
          scroll={false}
          aria-current={item.id === active ? "page" : undefined}
          className={cn(
            "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-1.5 text-[0.9375rem] font-medium whitespace-nowrap transition-colors",
            item.id === active ? "bg-pill text-ink shadow-card" : "text-muted hover:bg-ink/5 hover:text-ink",
          )}
        >
          {item.label}
          {item.count ? <span className="font-semibold tabular-nums text-accent">{item.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

// Dialog -------------------------------------------------------------------

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    // Also runs when Next.js hides this page. A hidden open dialog would block the visible page.
    return () => dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={id}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-ink shadow-float transition duration-200 ease-out backdrop:bg-black/50 starting:open:translate-y-3 starting:open:opacity-0"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 id={id} className="pt-2 text-lg font-semibold">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {open && children}
    </dialog>
  );
}

// Page states --------------------------------------------------------------

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-line", className)} />;
}

export function ListSkeleton() {
  return (
    <div className="divide-y divide-line" role="status" aria-label="Loading">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex flex-col gap-2.5 p-4">
          <div className="flex justify-between gap-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-28" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6" role="status" aria-label="Loading">
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-36" />
      <Skeleton className="h-52" />
    </div>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
      <p className="max-w-[36ch] text-muted">{children}</p>
      {action}
    </div>
  );
}

export function DataGate({ what, skeleton, children }: { what: string; skeleton: ReactNode; children: (data: Workspace, now: number) => ReactNode }) {
  const { status, data, now } = useData();
  if (status === "loading") return skeleton;
  if (status === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 px-6 py-14 text-center">
        <p className="max-w-[36ch]">We could not load {what}. Check your connection, then try again.</p>
        <Button variant="primary" onClick={retryLoad}>
          Try again
        </Button>
      </div>
    );
  }
  return children(data, now);
}

// Layout -------------------------------------------------------------------

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-4 shadow-card transition-shadow duration-300 hover:shadow-lift lg:p-6">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** List and detail. Phones show one at a time, computers show both. */
export function SplitView({ detailOpen, list, panel, children }: { detailOpen: boolean; list: ReactNode; panel?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-3 lg:pr-3 lg:pb-3">
      <div className={cn("flex-1 bg-surface lg:block lg:overflow-y-auto lg:rounded-2xl lg:shadow-card", detailOpen && "hidden")}>{list}</div>
      <div className={cn("min-w-0 flex-1 flex-col lg:flex lg:overflow-y-auto", detailOpen ? "flex" : "hidden", panel && "bg-surface lg:rounded-2xl lg:shadow-card")}>{children}</div>
    </div>
  );
}

export function PageBody({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex-1 lg:overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 lg:px-6 lg:pt-2 lg:pb-10">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}
