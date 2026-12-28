import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeSwitch } from "@/components/theme-switch";
import { OrderBadge } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

function Waves() {
  return (
    <svg viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-20 w-full overflow-visible lg:h-[46%]">
      <defs>
        <linearGradient id="wave-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="[stop-color:light-dark(#ffd9b0,#5c2c05)]" />
          <stop offset="1" className="[stop-color:light-dark(#ff9a3d,#c25a00)]" />
        </linearGradient>
        <linearGradient id="wave-front" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff7a00" />
          <stop offset="1" stopColor="#ffa726" />
        </linearGradient>
      </defs>
      <path d="M0 250C130 130 250 330 420 220S650 20 800 50V400H0Z" fill="url(#wave-back)" className="origin-bottom transition duration-1000 ease-out group-hover/hero:scale-y-115" />
      <path d="M0 330C180 230 320 370 500 270S720 110 800 130V400H0Z" fill="url(#wave-front)" className="origin-bottom transition duration-700 ease-out group-hover/hero:scale-y-90" />
    </svg>
  );
}

/** What the product does, using the first sample chat. */
function ChatToOrder() {
  return (
    <div aria-hidden="true" className="hidden w-full max-w-md flex-col gap-3 lg:flex">
      <p className="max-w-[80%] self-start rounded-2xl rounded-bl-md bg-surface px-4 py-3 shadow-card transition duration-300 ease-out hover:-translate-y-1">Meher block heel black 38 ache? Dam koto?</p>
      <p className="max-w-[80%] self-end rounded-2xl rounded-br-md bg-ink px-4 py-3 text-surface transition duration-300 ease-out hover:-translate-y-1">Ji, stock e ache. Dam 1450 taka.</p>
      <div className="mt-2 flex items-center justify-between gap-4 rounded-2xl bg-surface p-4 shadow-float transition duration-300 ease-out hover:-translate-y-1.5">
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

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh content-start gap-3 bg-surface p-3 lg:grid-cols-[1.1fr_1fr] lg:content-stretch">
      <div className="group/hero relative isolate flex flex-col gap-6 overflow-hidden rounded-3xl bg-primary-tint p-6 pb-20 lg:justify-between lg:gap-10 lg:p-12">
        <Waves />
        <Logo large />
        <p className="max-w-[14ch] text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-5xl">
          Turn conversations into <span className="text-primary-strong">sales.</span>
        </p>
        <ChatToOrder />
      </div>
      <div className="flex flex-col px-3 py-6 lg:justify-center lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <LoginForm />
          <p className="mt-5 mb-3 flex gap-5 text-sm">
            <Link href="/privacy" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink">
              Privacy
            </Link>
            <Link href="/data-deletion" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink">
              Data deletion
            </Link>
          </p>
          <ThemeSwitch />
        </div>
      </div>
    </main>
  );
}
