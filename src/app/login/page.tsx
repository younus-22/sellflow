import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

function Waves() {
  return (
    <svg viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-36 w-full lg:h-[42%]">
      <defs>
        <linearGradient id="wave-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a2f00" />
          <stop offset="1" stopColor="#ff7a00" />
        </linearGradient>
        <linearGradient id="wave-front" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff7a00" />
          <stop offset="1" stopColor="#ffa726" />
        </linearGradient>
      </defs>
      <path d="M0 330C130 210 250 390 420 280S650 60 800 90V400H0Z" fill="url(#wave-back)" opacity=".65" />
      <path d="M0 385C180 300 320 420 500 330S720 170 800 190V400H0Z" fill="url(#wave-front)" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <main className="relative grid min-h-dvh overflow-hidden lg:grid-cols-[1.15fr_1fr]">
      <div className="relative flex flex-col justify-end px-6 pt-10 pb-6 lg:justify-center lg:px-16 lg:pb-40">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_10%_0%,#5a2600_0%,transparent_100%)]" />
        <Logo large />
        <p className="mt-4 text-xl font-medium lg:mt-6 lg:text-2xl">
          Turn conversations into <span className="text-primary">sales.</span>
        </p>
      </div>
      <Waves />
      <div className="relative flex flex-col px-4 pb-40 lg:justify-center lg:border-l lg:border-line lg:bg-page lg:px-12 lg:pb-0">
        <div className="mx-auto w-full max-w-md">
          <LoginForm />
          <p className="mt-5 flex gap-5 px-1 text-sm lg:px-0">
            <Link href="/privacy" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink">
              Privacy
            </Link>
            <Link href="/data-deletion" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink">
              Data deletion
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
