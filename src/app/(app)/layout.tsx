import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";

// The shell reads the address, so it needs a Suspense boundary.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" role="status" aria-label="Loading" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
