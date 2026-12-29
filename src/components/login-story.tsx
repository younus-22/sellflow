import { OrderBadge } from "./ui";

/** The sample chat that becomes an order, arriving in that order. */
export function LoginStory() {
  return (
    <div aria-hidden="true" className="hidden w-full max-w-md flex-col gap-3 lg:flex">
      <p className="sf-arrive max-w-[80%] self-start rounded-2xl rounded-bl-md bg-surface px-4 py-3 shadow-card">Meher block heel black 38 ache? Dam koto?</p>
      <p className="sf-arrive sf-arrive-2 max-w-[80%] self-end rounded-2xl rounded-br-md bg-ink px-4 py-3 text-surface">Ji, stock e ache. Dam 1450 taka.</p>
      <div className="sf-arrive sf-arrive-3 mt-2 flex items-center justify-between gap-4 rounded-2xl bg-surface p-4 shadow-float">
        <div>
          <p className="font-semibold">Order #104</p>
          <p className="text-[0.9375rem] text-muted">Meher Block Heel, Black, 38</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <p className="font-semibold tabular-nums">৳1,530</p>
          <OrderBadge status="pending_review" />
        </div>
      </div>
    </div>
  );
}
