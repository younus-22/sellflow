import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";

export function PublicPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:py-10">
      <Link href="/login" className="inline-flex min-h-11 items-center">
        <Logo />
      </Link>
      <main className="mt-6 rounded-2xl bg-surface p-5 shadow-card lg:p-10">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 rounded-xl bg-waiting-tint p-4 text-waiting">
          Draft text. Replace the parts in [brackets] and have it checked before you publish this page.
        </p>
        <div className="mt-6 flex flex-col gap-4 text-ink/90 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal">
          {children}
        </div>
      </main>
    </div>
  );
}
