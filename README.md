# Glow — an animated glow border around any element

Wraps its children and runs light along the edge. The effect Revolut uses in
onboarding to say "look here" without an arrow.

**This is not a package — it's a file.** Copy `components/glow.tsx` into your
project and edit it as your own code. Nothing installs, nothing auto-updates.

```bash
curl -O https://raw.githubusercontent.com/dan-rozhkov/glow-border/main/components/glow.tsx
```

```tsx
import { Glow } from "@/components/glow";

<Glow>
  <Card />
</Glow>
```

One dependency: React 18 (for `useInsertionEffect`). Styles live inside the
component and are injected into `head` on import — there is no CSS file to wire
up. On the server there is no `document`, so server-rendered markup ships
unstyled until hydration; if that matters, take the Tailwind version below,
where the CSS is part of the build.

## What's in here

| File | Why |
|---|---|
| `components/glow.tsx` | Everything in one file. Take this one if unsure |
| `components/glow-tailwind.tsx` + `styles/glow.css` | Same API, no style injection |
| `demo/index.html` | Live demo with sliders, opens on double-click |

## How it works

The border is the container's `padding`, and a conic gradient covering the whole
card shows through it. An opaque layer holding your children covers the middle of
that gradient. Rotation is an animation on the registered `--rg-angle` property.

There are no masks here, deliberately. The canonical recipe cuts the middle out
with `mask-composite: exclude`, but on mobile Safari that kills the layer
outright: the halo survives, the border itself never paints.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Turns the glow off |
| `mode` | `"arc" \| "comet" \| "steady"` | `"arc"` | Shape of the light |
| `from` | `string` | `#FFFFFF` | Glow color |
| `to` | `string` | `= from` | Second color along the arc |
| `speed` | `number` | `5` | Seconds per lap |
| `accel` | `number` | `0` | 0 is even, 1 speeds up and slows down |
| `arc` | `number` | `0.34` | Share of the lap the arc covers, `arc` mode only |
| `ring` | `number` | `1.5` | Border thickness, px |
| `halo` | `number` | `18` | Halo blur radius, px. `0` removes the halo |
| `haloOpacity` | `number` | `0.4` | Halo opacity |
| `radius` | `number` | `18` | Outer corner radius, px |
| `background` | `string` | `#14141D` | Opaque fill behind the children |
| `offColor` | `string` | `#2A2A39` | Line color where the gradient is transparent |
| `inline` | `boolean` | `false` | `inline-flex` instead of `block` |

Plus `className` and `style`, both forwarded to the outer container.

## Three modes

```tsx
{/* an arc travelling the perimeter — highlight one element */}
<Glow mode="arc" speed={5} />

{/* a comet — "we're checking", progress without a percentage */}
<Glow mode="comet" speed={1.4} accel={0.7} />

{/* a steady border, no motion — when animation would be noise */}
<Glow mode="steady" halo={12} haloOpacity={0.25} />
```

`accel` is the shape of a curve, not a second animation: the value stretches
`animation-timing-function` from a straight line into an S. At `0` you get
exactly `linear`. At `0.7` the comet creeps at the start, tears through the
middle of the lap and brakes at the end — it reads as "the system is thinking".

## Turning it off

`enabled={false}` drops the halo and stops the animation but keeps the geometry:
where the glow was, a flat `offColor` line of the same thickness remains. Layout
doesn't jump, so the prop is safe to flip on every onboarding step.

```tsx
<Glow enabled={step === 2}>
  <PassportUpload />
</Glow>
```

## What will break

**The fill behind the children must be opaque.** This is not a styling
preference but a condition of the technique: that fill is what covers the middle
of the gradient. Make `background` semi-transparent and the gradient shows
through the entire block. Default is `#14141D`; set your own through the prop,
not through a class on the child.

**One or two of these per screen.** Animating `--rg-angle` forces the browser to
repaint the gradient every frame, and the compositor can't help. This does not
go on a list of twenty cards.

**`mode="comet"` uses `color-mix`.** Safari 16.2+, Chrome 111+, Firefox 113+.
Below that the gradient fails to build and there is no comet. If you need older
Safari, replace the two `color-mix` lines in the component with
`rgba(255,255,255,.32)` and `rgba(255,255,255,.85)`, giving up the ability to
color the comet through a prop.

**`@property` — Chrome 85+, Safari 16.4+, Firefox 128+.** Below that the angle
doesn't animate: the border stands still at 0deg. That's an acceptable fallback,
but check that a static border doesn't read as a bug in your UI.

**Reduced motion is handled.** `prefers-reduced-motion: reduce` stops the
rotation and pins the angle at 210deg — the gradient stays along the edge, the
movement goes. There is no prop for this, and there shouldn't be.

---

# Tailwind version

Same props, no style injection. Copy two files: `components/glow-tailwind.tsx`
and `styles/glow.css`.

```css
/* app.css */
@import "tailwindcss";
@import "./styles/glow.css";
```

## What goes where

JSX carries the geometry — `relative isolate`, `rounded-[var(--rg-radius)]`,
`p-[var(--rg-ring)]`, `absolute inset-0`. The gradient and the rotation stay in
CSS as six utilities: `glow-layer`, `glow-halo`, `glow-arc`, `glow-comet`,
`glow-steady`, `glow-off`.

That split isn't laziness. `@property` and `@keyframes` cannot be expressed as
utilities at all, and
`cubic-bezier(var(--rg-accel), 0, calc(1 - var(--rg-accel)), 1)` inside an
arbitrary value becomes a string nobody will read six months from now.

**The order of utilities in `styles/glow.css` is logic, not formatting.**
`glow-halo` clears the background set by `glow-layer`, so it comes after it;
`glow-steady` fills the halo back in, so it comes after `glow-halo`; `glow-off`
beats every mode, so it comes last. Class order in JSX has no say — the CSS file
decides. Reorder the blocks and the disabled state breaks.

## Numeric props go through style, not classes

```tsx
// doesn't work: Tailwind builds classes by scanning source,
// and this string isn't in it
<span className={`[--rg-speed:${speed}s]`} />

// works
<div style={{ "--rg-speed": `${speed}s` } as CSSProperties} />
```

The component does exactly that: all twelve parameters go into `style` as one
object, and the classes stay static. If you want preset variants as classes,
spell each one out in full — the JIT won't see anything assembled at runtime.

## Tailwind v3

`@utility` landed in v4. On v3 the same rules go into `@layer components` as
plain classes, and `@keyframes` into `theme.extend.keyframes` in
`tailwind.config.js`. Rule order inside the layer matters just the same.

---

## Demo

All modes with sliders: [Glow Border Cookbook](https://claude.ai/code/artifact/ff58c6a0-cb8b-4ebb-83a8-65f7a7b9551e)

## License

MIT
