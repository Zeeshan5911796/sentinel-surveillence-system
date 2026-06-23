# Shop Surveillance System — Design Tokens

**Design direction: Tactical Clarity**

A surveillance dashboard should feel like the control room of a competent, confident organization — not a startup marketing site. The visual language is borrowed from operations tooling and professional SaaS: decisive typography, a restrained palette that escalates precisely when something is wrong, and generous whitespace that keeps the operator's attention exactly where it needs to be.

---

## Design Rationale

### The problem with "security" UI

Most surveillance software looks either like a police-station monitor (dense, dark, aggressive) or like a generic SaaS dashboard (friendly cards, pastel accents). Neither is right for a shop owner who checks this daily. They need *calm confidence* in normal state and *immediate clarity* when something is wrong.

The solution is **Tactical Clarity**: a neutral, professional baseline that uses color exclusively as signal — not decoration.

---

## Color Palette

### Philosophy

One decisive accent color (amber) for the neutral-to-alert gradient. A single true danger color (crimson) reserved for weapons only — the worst event type. Everything else is achromatic slate.

The light mode uses warm off-white (not pure white) so the interface reads as a physical document. The dark mode uses deep slate (not black) so it doesn't feel like a terminal.

### Base colors (OKLCH)

| Token name | Light value | Dark value | Usage |
|---|---|---|---|
| Background | oklch(0.98 0.005 250) | oklch(0.12 0.015 250) | Page background |
| Surface | oklch(1.00 0.000 0) | oklch(0.16 0.015 250) | Cards, panels |
| Surface raised | oklch(0.97 0.005 250) | oklch(0.20 0.015 250) | Hover states, subtle elevation |
| Border | oklch(0.88 0.010 250) | oklch(0.25 0.015 250) | Dividers, card edges |
| Border subtle | oklch(0.93 0.005 250) | oklch(0.20 0.012 250) | Table rows, subtle separators |
| Foreground | oklch(0.14 0.020 250) | oklch(0.96 0.010 250) | Primary text |
| Foreground muted | oklch(0.45 0.015 250) | oklch(0.60 0.015 250) | Secondary text, labels |
| Foreground subtle | oklch(0.65 0.010 250) | oklch(0.42 0.012 250) | Placeholder, disabled |

### Accent (Primary)

The system accent is a **cool slate-blue**. Used for interactive elements, active nav items, links. Confident without being loud.

| Token | Light | Dark |
|---|---|---|
| Primary | oklch(0.40 0.18 250) | oklch(0.65 0.18 250) |
| Primary foreground | oklch(0.98 0.00 0) | oklch(0.10 0.00 0) |
| Primary hover | oklch(0.32 0.18 250) | oklch(0.70 0.18 250) |

### Semantic alert colors

The alert system uses **three tiers** with deliberate visual weight difference:

| Tier | Semantic | Color family | Reasoning |
|---|---|---|---|
| 1 | Weapon detected | Crimson red | Hardest possible signal — this is an emergency |
| 2 | Trespassing | Amber / orange | Concerning but not lethal — needs attention, not panic |
| 3 | Attendance / success | Forest green | Positive confirmation, calm |
| 4 | Info / notification | Cool slate-blue | Neutral informational |

**Weapon alert (crimson):**
- Light: oklch(0.45 0.24 15) — deep crimson, readable on white
- Dark: oklch(0.65 0.24 15) — vivid crimson, high contrast on dark
- Background tint: 12% opacity of the base color on surface
- Border: 25% opacity — a colored border that's unmistakably "danger" without screaming

**Trespass alert (amber):**
- Light: oklch(0.52 0.20 55) — deep amber/burnt orange
- Dark: oklch(0.72 0.18 55) — warm amber, reads clearly
- Background tint: 10% opacity
- Border: 20% opacity

**Success / attendance (green):**
- Light: oklch(0.42 0.16 150) — forest green, trust-inducing
- Dark: oklch(0.62 0.16 150) — vivid green, clear on slate
- Background tint: 10% opacity

**Info (blue-slate):**
- Light: oklch(0.44 0.16 240) — professional informational blue
- Dark: oklch(0.66 0.16 240) — clear on slate

### Semantic status surfaces

For alert rows and event badges, tinted backgrounds with colored borders:

- `weapon-surface`: 8% crimson + 1px crimson border
- `trespass-surface`: 8% amber + 1px amber border
- `success-surface`: 8% green + 1px green border
- `info-surface`: 8% blue + 1px blue border

---

## Typography

### Font choices

**Display + Body: DM Sans**
Geometric-humanist. Professional without corporate stiffness. Excellent letter-spacing at large sizes; the optical weight distribution reads as "authoritative" without being heavy. Available on Google Fonts.

Alternatives if DM Sans is unavailable: Plus Jakarta Sans → Sora → fallback system-ui.

**Monospace: IBM Plex Mono**
IBM Plex Mono carries a legacy of precision instruments. Used for: timestamps, confidence values, event IDs, clip durations, IP addresses. The "mono" aesthetic signals "machine-generated data" at a glance.

Alternatives: JetBrains Mono → Fira Code → monospace.

### Type scale (1.25 ratio, rem-based)

| Name | Size | Weight | Line height | Usage |
|---|---|---|---|---|
| `--text-xs` | 0.75rem | 400–500 | 1.4 | Metadata, timestamps in rows |
| `--text-sm` | 0.875rem | 400 | 1.5 | Body text, table cells |
| `--text-base` | 1rem | 400 | 1.6 | Primary body |
| `--text-lg` | 1.125rem | 500 | 1.4 | Card headings |
| `--text-xl` | 1.25rem | 600 | 1.3 | Page section headings |
| `--text-2xl` | 1.5rem | 600 | 1.2 | Page H1 |
| `--text-3xl` | 1.875rem | 700 | 1.1 | Dashboard number callouts |
| `--text-4xl` | 2.25rem | 700 | 1.0 | Hero numbers (attendance count, events today) |

Letter spacing rules:
- Headings above `text-xl`: `-0.02em`
- Body: `0em`
- Monospace / data: `0.01em`
- All-caps labels: `0.08em`

---

## Spacing Scale

8-point grid. All spacing values are multiples of 0.5rem (8px base).

| Token | Value | Usage |
|---|---|---|
| `--space-0.5` | 0.125rem (2px) | Internal padding, icon margin |
| `--space-1` | 0.25rem (4px) | Tight gaps |
| `--space-2` | 0.5rem (8px) | Inline gaps, badge padding |
| `--space-3` | 0.75rem (12px) | Form field internal |
| `--space-4` | 1rem (16px) | Base unit — standard gap |
| `--space-5` | 1.25rem (20px) | Section internal |
| `--space-6` | 1.5rem (24px) | Card padding |
| `--space-8` | 2rem (32px) | Section gap |
| `--space-10` | 2.5rem (40px) | Major section breaks |
| `--space-12` | 3rem (48px) | Page padding horizontal |
| `--space-16` | 4rem (64px) | Hero breathing room |
| `--space-24` | 6rem (96px) | Top of content area from header |

---

## Elevation / Shadows

Shadows are cool-tinted (slate blue undertone), not warm or neutral. This keeps the dashboard feeling coherent.

| Level | Shadow | Usage |
|---|---|---|
| `--shadow-sm` | `0 1px 2px oklch(0.12 0.02 250 / 0.08)` | Cards in light mode |
| `--shadow-md` | `0 4px 12px oklch(0.12 0.02 250 / 0.10), 0 1px 3px oklch(0.12 0.02 250 / 0.08)` | Dropdowns, modals |
| `--shadow-lg` | `0 16px 40px oklch(0.12 0.02 250 / 0.16), 0 4px 12px oklch(0.12 0.02 250 / 0.10)` | Elevated drawers |

Dark mode: shadows are nearly invisible (surfaces are already dark); instead, borders carry the elevation signal.

---

## Motion Principles

**Principle: Motion serves attention, not decoration.**

The surveillance dashboard has a professional user who may be stressed. Gratuitous animation increases cognitive load. Motion is used only to:
1. Orient the user during state transitions (toggle on/off)
2. Draw attention to new alerts (subtle pulse)
3. Confirm actions (brief scale feedback on button clicks)

### Timing

| Token | Duration | Easing | Usage |
|---|---|---|---|
| `--duration-fast` | 100ms | ease-out | Hover states, micro-feedback |
| `--duration-base` | 200ms | ease-in-out | Panel transitions, dropdowns |
| `--duration-slow` | 350ms | ease-in-out | Page-level transitions |
| `--duration-xslow` | 600ms | ease-in-out | Alert pulse entrance |

### Easing

- `ease-out` for entrances (things arriving should decelerate)
- `ease-in-out` for cross-fades
- `linear` only for looping animations (camera status pulse)

### Specific motion rules

- **Alert pulse:** Weapon alert rows get a single `box-shadow` pulse animation on mount (one cycle, 600ms). Not a loop — that would be anxiety-inducing.
- **Sidebar collapse:** `max-width` transition, 200ms ease-in-out. Icon labels fade with opacity.
- **Toggle button:** The pill slides between states with a 150ms transform. The color change is instantaneous (no color fade — binary state should feel binary).
- **Notification badge:** Count change triggers a brief `scale(1.2) → scale(1)` bounce at 150ms.
- **Table rows:** New rows entering animate with `opacity: 0 → 1` over 200ms, `translateY(8px) → 0`.

---

## Border Radius

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | 4px | Badges, small pills |
| `--radius-md` | 8px | Cards, inputs, buttons |
| `--radius-lg` | 12px | Modals, large cards |
| `--radius-xl` | 16px | Hero sections |
| `--radius-full` | 9999px | Toggle pill, avatar |

---

## Iconography

Using Lucide icons (already common in shadcn projects). Icon weight: 1.5px stroke, size 16px inline / 20px standalone. Color always inherits from `currentColor`.

Key icon choices:
- Weapon alert: `shield-alert` (not a gun — avoids literal depiction)
- Trespassing: `user-x`
- Recording: `video`
- Attendance: `clock`
- Live feed: `radio`
- Settings: `settings-2`
- Notifications: `bell`
- Admin: `shield`

---

## Design anti-patterns to avoid

- Purple/violet gradients (used everywhere, meaningless)
- Glassmorphism (backdrop-blur on cards — adds visual noise without information)
- Neon glow effects (surveillance ≠ gaming)
- Multiple competing accent colors (destroys the alert hierarchy)
- Cards nested inside cards (visual depth without semantic depth)
- Emoji as icons (unprofessional in a security context)
- "Hero + 3 feature cards" layout on the dashboard (this is a working tool, not a marketing page)
