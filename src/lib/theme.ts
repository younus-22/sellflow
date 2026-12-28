import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

const KEY = "theme";
const listeners = new Set<() => void>();

const isFixed = (value: unknown): value is "light" | "dark" => value === "light" || value === "dark";

// No data-theme means System. The colours in globals.css then follow the device.
function read(): Theme {
  const value = document.documentElement.dataset.theme;
  return isFixed(value) ? value : "system";
}

function apply(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // Another open tab changed the theme.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) apply(isFixed(event.newValue) ? event.newValue : "system");
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is blocked. The choice still works until the page reloads.
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !document.startViewTransition) apply(theme);
  else document.startViewTransition(() => apply(theme));
}

export const useTheme = () => useSyncExternalStore(subscribe, read, () => "system" as Theme);
