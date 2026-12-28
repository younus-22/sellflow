"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, cn } from "@/components/ui";
import { signIn } from "@/lib/data";
import type { Role } from "@/lib/types";

export function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("owner");

  return (
    <form
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 lg:border-0 lg:bg-transparent lg:p-0"
      onSubmit={(event) => {
        event.preventDefault();
        signIn(role);
        router.push("/orders");
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
      <Field label="Email">{(props) => <Input {...props} type="email" autoComplete="off" />}</Field>
      <Field label="Password">{(props) => <Input {...props} type="password" autoComplete="off" />}</Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Preview as</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["owner", "moderator"] as const).map((option) => (
            <label
              key={option}
              className={cn(
                "flex min-h-11 items-center gap-2.5 rounded-[10px] border px-3 font-medium capitalize",
                role === option ? "border-primary bg-primary-tint" : "border-control",
              )}
            >
              <input type="radio" name="role" checked={role === option} onChange={() => setRole(option)} className="size-4 accent-primary" />
              {option}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">This is a sample build. No account is checked, so you can leave the fields empty.</p>
      </fieldset>

      <Button type="submit" variant="primary">
        Log in
      </Button>
    </form>
  );
}
