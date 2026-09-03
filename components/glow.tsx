"use client";

import { CSSProperties, ReactNode, useInsertionEffect } from "react";

/**
 * An animated glow border around any element.
 *
 * The border is the container's padding, and a conic gradient covering the
 * whole card shows through it. An opaque layer holding the children covers the
 * middle of that gradient. There are no masks here, deliberately:
 * mask-composite kills the whole layer on mobile Safari.
 *
 * One requirement: the fill behind the children must be opaque, or the
 * gradient shows through the entire block. Set it with the `background` prop.
 */

export type GlowMode = "arc" | "comet" | "steady";

export interface GlowProps {
  children: ReactNode;

  /** Turns the glow off. Geometry is unchanged: a flat `offColor` line of the
   *  same thickness stays where the glow was, so layout doesn't jump. */
  enabled?: boolean;

  /** arc — an arc travels the perimeter. comet — a narrow head with a tail.
   *  steady — a flat border all the way round, no motion. */
  mode?: GlowMode;

  /** Glow color. `to` sets the shift along the arc; it defaults to `from`,
   *  which makes the glow a single color. */
  from?: string;
  to?: string;

  /** Seconds per lap. */
  speed?: number;
  /** 0 is even rotation, 1 speeds up mid-lap and brakes at the end. */
  accel?: number;
  /** Share of the lap the glowing arc covers (0–1). mode="arc" only. */
  arc?: number;

  /** Border thickness, px. */
  ring?: number;
  /** Halo blur radius, px. 0 removes the halo. */
  halo?: number;
  /** Halo opacity. White needs less than a color: .32 against .55. */
  haloOpacity?: number;

  /** Outer corner radius, px. */
  radius?: number;
  /** Opaque fill behind the children — required, see the note above. */
  background?: string;
  /** Line color where the gradient is transparent, and while disabled. */
  offColor?: string;

  /** inline-flex instead of block — for buttons and small elements. */
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}

const CSS = `
@property --rg-angle {
  syntax: "<angle>";
  initial-value: 0deg;
  inherits: false;
}

.rg {
  position: relative;
  display: block;
  box-sizing: border-box;
  border-radius: var(--rg-radius);
  padding: var(--rg-ring);
  isolation: isolate;
}
.rg--inline { display: inline-flex; }

.rg-ring,
.rg-halo {
  position: absolute;
  border-radius: inherit;
  pointer-events: none;
  background-color: var(--rg-off);
  animation: rg-lap var(--rg-speed) infinite;
  animation-timing-function: cubic-bezier(var(--rg-accel), 0, calc(1 - var(--rg-accel)), 1);
}
.rg-ring { inset: 0; }
.rg-halo {
  inset: calc(var(--rg-halo) * -.45);
  background-color: transparent;
  filter: blur(var(--rg-halo));
  opacity: var(--rg-halo-opacity);
}

.rg-inner {
  position: relative;
  box-sizing: border-box;
  border-radius: calc(var(--rg-radius) - var(--rg-ring));
  background: var(--rg-bg);
}

@keyframes rg-lap { to { --rg-angle: 1turn; } }

/* arc: a single colour stop when from and to match */
.rg--arc .rg-ring,
.rg--arc .rg-halo {
  background-image: conic-gradient(
    from var(--rg-angle),
    transparent 0turn,
    var(--rg-from) calc(var(--rg-arc) * .45),
    var(--rg-to) var(--rg-arc),
    transparent min(calc(var(--rg-arc) + .07turn), 1turn),
    transparent 1turn
  );
}

/* comet: a narrow head with a long fading tail */
.rg--comet .rg-ring,
.rg--comet .rg-halo {
  background-image: conic-gradient(
    from var(--rg-angle),
    transparent 0turn,
    transparent .62turn,
    color-mix(in srgb, var(--rg-from) 32%, transparent) .88turn,
    color-mix(in srgb, var(--rg-from) 85%, transparent) .975turn,
    var(--rg-to) 1turn
  );
}

/* a flat border all the way round */
.rg--steady .rg-ring,
.rg--steady .rg-halo {
  background-image: none;
  animation: none;
}
.rg--steady .rg-ring { background-color: var(--rg-from); }
.rg--steady .rg-halo { background-color: var(--rg-from); }

/* disabled: same geometry, a flat line instead of the glow */
.rg--off .rg-ring {
  background-image: none;
  background-color: var(--rg-off);
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .rg-ring, .rg-halo {
    animation: none !important;
    --rg-angle: 210deg;
  }
}
`;

const STYLE_ID = "glow-border-styles";

/** Dedup on the tag in the document, not a module flag: Fast Refresh
 *  re-evaluates the module on every save and resets the flag, which piled up
 *  dozens of identical stylesheets over a dev session. */
function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;
  const tag = document.createElement("style");
  tag.id = STYLE_ID;
  tag.textContent = CSS;
  document.head.appendChild(tag);
}

/* On the client the styles land at import time — before the first frame,
 * not after an effect. On the server there is no document, so SSR markup
 * ships unstyled: use the Tailwind version there, its CSS is in the build. */
injectStyles();

function useGlowStyles() {
  useInsertionEffect(injectStyles, []);
}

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
  className = "",
  style,
}: GlowProps) {
  useGlowStyles();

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

  const classes = [
    "rg",
    `rg--${mode}`,
    inline ? "rg--inline" : "",
    enabled ? "" : "rg--off",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} style={vars}>
      {/* the halo is always mounted: a layer mounted later starts at angle 0
          and stays out of phase with the ring forever */}
      <span className="rg-halo" aria-hidden="true" />
      <span className="rg-ring" aria-hidden="true" />
      <div className="rg-inner">{children}</div>
    </div>
  );
}
