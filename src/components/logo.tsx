import { useId } from "react";

// Temporary redraw of the SellFlow logo. When the original file arrives,
// replace LogoMark here and src/app/icon.svg.

export function LogoMark({ className }: { className?: string }) {
  // Unique per copy: a gradient inside a hidden copy would not paint in the others.
  const id = useId();
  return (
    <svg viewBox="0 0 252 130" className={`group/logo overflow-visible ${className ?? ""}`} role="img" aria-label="SellFlow">
      <defs>
        <linearGradient id={`${id}-letter`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:light-dark(#3d434d,#ffffff)]" />
          <stop offset="1" className="[stop-color:light-dark(#14171c,#c3c9d2)]" />
        </linearGradient>
        <linearGradient id={`${id}-arrow`} gradientUnits="userSpaceOnUse" x1="140" y1="122" x2="246" y2="26">
          <stop offset="0" className="[stop-color:light-dark(#3d434d,#ffffff)]" />
          <stop offset=".45" stopColor="#ff7a00" />
          <stop offset="1" stopColor="#ffa726" />
        </linearGradient>
        <linearGradient id={`${id}-base`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ffa726" />
          <stop offset="1" stopColor="#ff5c00" />
        </linearGradient>
      </defs>
      <path
        d="M196 3 213 27H88c-15 0-23 6-23 15s8 14 21 14h62c30 0 39 25 20 41l-34 28-28-26-22 22H62l42-41 29 27 14-12c6-5 4-10-4-10H83c-32 0-52-17-52-42C31 18 53 3 85 3Z"
        fill={`url(#${id}-letter)`}
      />
      <path d="M36 88h46l-33 39H2Z" fill={`url(#${id}-base)`} />
      <path d="m136 125 78-68-12-13 48-22-15 50-10-10-68 63Z" fill={`url(#${id}-arrow)`} className="transition duration-300 ease-out group-hover/logo:translate-x-2 group-hover/logo:-translate-y-2" />
    </svg>
  );
}

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "inline-flex items-center gap-3" : "inline-flex items-center gap-2.5"}>
      <LogoMark className={large ? "h-9 w-auto" : "h-7 w-auto"} />
      <span
        className={`font-semibold tracking-tight ${large ? "text-2xl" : "text-lg"}`}
        aria-hidden="true"
      >
        sellflow<span className="text-primary-strong">.app</span>
      </span>
    </span>
  );
}
