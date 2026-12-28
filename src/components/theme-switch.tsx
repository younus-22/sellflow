"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { setTheme, useTheme } from "@/lib/theme";
import type { Theme } from "@/lib/theme";
import { cn } from "./ui";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeSwitch({ className }: { className?: string }) {
  const theme = useTheme();
  const index = THEMES.findIndex((option) => option.value === theme);
  return (
    <div role="group" aria-label="Theme" className={cn("relative grid grid-cols-3 rounded-xl bg-ink/6 p-1", className)}>
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-pill shadow-card transition-transform duration-300 ease-out"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {THEMES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className={cn(
            "group/theme relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium transition-colors",
            theme === value ? "text-ink" : "text-muted hover:text-ink",
          )}
        >
          <Icon className={cn("size-4 transition duration-300 group-hover/theme:scale-115 group-hover/theme:rotate-12", theme === value && "text-primary-strong")} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

/** One icon for the phone header. It opens the phone's own menu. */
export function ThemeMenu({ className }: { className?: string }) {
  const theme = useTheme();
  const Icon = THEMES.find((option) => option.value === theme)!.icon;
  return (
    <label className={cn("relative grid size-11 shrink-0 place-items-center rounded-xl text-muted has-focus-visible:outline-2 has-focus-visible:outline-primary-strong", className)}>
      <Icon className="size-5" aria-hidden />
      <select aria-label="Theme" value={theme} onChange={(event) => setTheme(event.target.value as Theme)} className="absolute inset-0 cursor-pointer bg-surface text-base text-ink opacity-0">
        {THEMES.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
