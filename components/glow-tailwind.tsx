"use client";

import { CSSProperties, ReactNode } from "react";

/**
 * The Tailwind version. Requires glow.css imported alongside Tailwind:
 * that's where @property, @keyframes and the gradient utilities live.
 *
 * Numeric props go into style, not classes: Tailwind builds classes by
 * scanning source, and a string like `[--rg-speed:${speed}s]` is never in it,
 * so that class simply never makes the bundle.
 */

export type GlowMode = "arc" | "comet" | "steady";

export interface GlowProps {
  children: ReactNode;
  enabled?: boolean;
  mode?: GlowMode;
  from?: string;
  to?: string;
  speed?: number;
  accel?: number;
  arc?: number;
  ring?: number;
  halo?: number;
  haloOpacity?: number;
  radius?: number;
  background?: string;
  offColor?: string;
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}

const MODE: Record<GlowMode, string> = {
  arc: "glow-arc",
  comet: "glow-comet",
  steady: "glow-steady",
};

const cx = (...parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join(" ");

export function Glow({
  children,
  enabled = true,
  mode = "arc",
  from = "#FFFFFF",
  to,
  speed = 5,
  accel = 0,
  arc = 0.34,
  ring = 1.5,
  halo = 18,
  haloOpacity = 0.4,
  radius = 18,
  background = "#14141D",
  offColor = "#2A2A39",
  inline = false,
  className,
  style,
}: GlowProps) {
  const vars = {
    "--rg-from": from,
    "--rg-to": to ?? from,
    "--rg-speed": `${speed}s`,
    "--rg-accel": String(accel),
    "--rg-arc": `${arc}turn`,
    "--rg-ring": `${ring}px`,
    "--rg-halo": `${halo}px`,
    "--rg-halo-opacity": String(enabled && halo > 0 ? haloOpacity : 0),
    "--rg-radius": `${radius}px`,
    "--rg-bg": background,
    "--rg-off": offColor,
    ...style,
  } as CSSProperties;

  const layer = cx(
    "glow-layer pointer-events-none absolute rounded-[inherit]",
    MODE[mode],
    !enabled && "glow-off"
  );

  return (
    <div
      style={vars}
      className={cx(
        "relative isolate box-border rounded-[var(--rg-radius)] p-[var(--rg-ring)]",
        inline ? "inline-flex" : "block",
        className
      )}
    >
      {/* always mounted, otherwise it drifts out of phase with the ring */}
      <span aria-hidden="true" className={cx(layer, "glow-halo")} />
      <span aria-hidden="true" className={cx(layer, "inset-0")} />
      <div className="relative box-border rounded-[calc(var(--rg-radius)_-_var(--rg-ring))] bg-[var(--rg-bg)]">
        {children}
      </div>
    </div>
  );
}
