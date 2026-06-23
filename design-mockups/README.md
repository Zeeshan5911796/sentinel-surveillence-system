# Shop Surveillance System — Design Mockups

Visual identity, HTML look-book, and React component library for the FYP "Shop Surveillance System" webapp.

---

## Design Philosophy

The visual language is **Tactical Clarity**: the calm, confident aesthetic of professional operations tooling, not a startup marketing site. A shop owner checking their surveillance dashboard daily needs the UI to be invisible in normal state and unmissable when something is wrong.

This means a near-achromatic base (slate-blue undertone, not pure grey), a single decisive accent color for interactive elements, and a three-tier alert escalation system where color is used *exclusively as signal* — never as decoration. The light mode uses a warm off-white that reads like a physical document; the dark mode uses deep slate that never feels like a terminal.

The typographic pairing (DM Sans + IBM Plex Mono) reinforces this: DM Sans is geometric-humanist and authoritative without being heavy; IBM Plex Mono signals machine-generated data (timestamps, confidence values, IDs) at a glance and carries a legacy of precision instruments.

---

## Color Palette

All values are OKLCH. Hex approximations provided for quick reference.

### Light Mode

| Name | OKLCH | Hex approx | Usage |
|---|---|---|---|
| Background | `oklch(0.975 0.005 250)` | `#f5f5fa` | Page background |
| Surface | `oklch(1.000 0.000 0)` | `#ffffff` | Cards, panels |
| Foreground | `oklch(0.140 0.022 250)` | `#161822` | Primary text |
| Foreground muted | `oklch(0.440 0.018 250)` | `#636880` | Secondary text |
| Border | `oklch(0.875 0.012 250)` | `#dcdee8` | Standard borders |
| Primary | `oklch(0.405 0.185 250)` | `#3452c9` | Accent, buttons, links |
| Weapon alert | `oklch(0.455 0.240 15)` | `#c92020` | Weapon events only |
| Trespass alert | `oklch(0.520 0.200 55)` | `#c07010` | Trespassing events |
| Success | `oklch(0.420 0.160 150)` | `#1a7a45` | Attendance, positive |
| Info | `oklch(0.440 0.160 240)` | `#2060b0` | Neutral informational |

### Dark Mode

| Name | OKLCH | Hex approx | Usage |
|---|---|---|---|
| Background | `oklch(0.120 0.015 250)` | `#131520` | Page background |
| Surface | `oklch(0.160 0.015 250)` | `#1a1d2a` | Cards, panels |
| Foreground | `oklch(0.960 0.010 250)` | `#f0f1f8` | Primary text |
| Sidebar bg | `oklch(0.100 0.015 250)` | `#0f1018` | Sidebar (darker than surface) |
| Primary | `oklch(0.650 0.185 250)` | `#5577ff` | Accent (brighter in dark) |
| Weapon alert | `oklch(0.650 0.240 15)` | `#ff4040` | Weapon events |
| Trespass alert | `oklch(0.720 0.180 55)` | `#e89020` | Trespassing events |
| Success | `oklch(0.620 0.160 150)` | `#2ab865` | Attendance, positive |

---

## Typography

### Fonts

**Body & Display: DM Sans**
- Source: Google Fonts — `family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700`
- Geometric-humanist. Authoritative without corporate stiffness. Excellent at large sizes.
- Use for: all UI labels, headings, body text, button labels.

**Monospace: IBM Plex Mono**
- Source: Google Fonts — `family=IBM+Plex+Mono:wght@400;500`
- Legacy of precision instruments. Signals machine-generated data at a glance.
- Use for: timestamps, confidence values, event IDs, usernames, API/system strings.

### Scale

| Token | Size | Weight | Use |
|---|---|---|---|
| xs | 12px | 400–500 | Metadata, timestamps in table cells |
| sm | 14px | 400 | Body text, table cells |
| base | 16px | 400 | Primary body |
| lg | 18px | 500 | Card headings |
| xl | 20px | 600 | Section headings |
| 2xl | 24px | 600 | Page H1 |
| 3xl | 30px | 700 | Dashboard number callouts |
| 4xl | 36px | 700 | Clock display (attendance) |

Tracking: headings above xl use `letter-spacing: -0.02em`. Monospace uses `0.01em`.

---

## Spacing Scale

8-point grid. All values are multiples of `0.25rem` (`4px` base).

`2 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 96` px

---

## Component Inventory

| File | Description |
|---|---|
| `components/app-shell.tsx` | Root authenticated layout — sidebar + topbar + content slot; accepts `role` prop |
| `components/sidebar-nav.tsx` | Collapsible nav list with role-based items and active-route highlighting |
| `components/page-header.tsx` | H1 + subtitle + actions slot — standard page top |
| `components/notification-bell.tsx` | Bell icon button with unread count badge; opens dropdown |
| `components/live-feed-card.tsx` | Card with MJPEG embed, offline state, reconnect button, FPS display |
| `components/surveillance-toggle.tsx` | Start/Stop pill button reflecting detection service state |
| `components/recent-alerts.tsx` | Polled list of last N detection events |
| `components/alert-row.tsx` | Single alert: type icon, label, confidence pill, timestamp, optional thumbnail |
| `components/event-row.tsx` | Table row for the events log (inside shadcn Table) |
| `components/event-type-badge.tsx` | Weapon/trespass pill with semantic color; 3 size variants |
| `components/confidence-bar.tsx` | Animated visual confidence bar with numeric label |
| `components/clock-in-card.tsx` | Employee CTA card with live clock, state, demo-mode label |
| `components/role-badge.tsx` | Small pill for Admin / Shop Owner / Employee |
| `components/empty-state.tsx` | Icon + heading + subtitle + optional CTA; preset variants included |
| `components/data-table.tsx` | shadcn Table wrapper with consistent header styling, loading skeletons, sort indicators |

---

## HTML Look-book

All mockups are in `mockups/`. Open any file directly in a browser — no build step required.

| File | Screen | Theme |
|---|---|---|
| `01-login.html` | Login page | Light |
| `02-app-shell.html` | Authenticated layout — role switcher demo | Dark |
| `03-dashboard.html` | Owner dashboard: live feed + recent alerts + stats | Light |
| `04-events-list.html` | Detection events table with filters + pagination | Dark |
| `05-event-detail.html` | Single event: annotated snapshot + clip player + metadata | Light |
| `06-recordings.html` | Clip grid, date-grouped | Dark |
| `07-attendance-owner.html` | Attendance table: employees × dates | Light |
| `08-attendance-employee.html` | Employee clock in/out card with live clock | Dark |
| `09-admin-users.html` | User list with role badges + action dropdown | Light |
| `10-admin-user-create.html` | Create user form + success overlay with generated password | Light |

Dark-mode mockups: 02, 04, 06, 08 (4 of 10 are dark, exceeding the 3-minimum).

---

## Integration Guide

Steps for the webapp agent to port these into the Next.js app.

### Step 1 — Add tokens to globals.css

Open `tokens.shadcn.json`. It contains two blocks: `light` and `dark`.

In `webapp/app/globals.css`:

```css
@layer base {
  :root {
    /* Paste all key:value pairs from tokens.shadcn.json "light" block here */
    --background: oklch(0.975 0.005 250);
    --foreground: oklch(0.140 0.022 250);
    /* ... all other light tokens ... */

    /* Custom additions */
    --weapon-alert: oklch(0.455 0.240 15);
    /* ... etc ... */
  }

  .dark {
    /* Paste all key:value pairs from tokens.shadcn.json "dark" block here */
    --background: oklch(0.120 0.015 250);
    /* ... all other dark tokens ... */
  }
}
```

The `--radius`, `--sidebar-*`, `--chart-*` variables are all included in the token file and follow shadcn naming conventions.

### Step 2 — Add fonts to layout.tsx

```tsx
// webapp/app/layout.tsx
import { DM_Sans, IBM_Plex_Mono } from 'next/font/google';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  // Optical size axis: 9..40
  axes: ['opsz'],
  weight: ['300', '400', '500', '600', '700'],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${ibmPlexMono.variable}`}>
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
```

Then update your Tailwind config to use the CSS variables:
```js
// tailwind.config.ts
theme: {
  extend: {
    fontFamily: {
      sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      mono: ['var(--font-mono)', 'monospace'],
    },
  },
}
```

### Step 3 — Copy components

```bash
cp design-mockups/components/*.tsx webapp/components/
```

All components use `@/components/ui/*` import paths which resolve to the shadcn primitives the foundation agent installs.

### Step 4 — Install required shadcn components

The design components depend on these shadcn primitives. Install any that aren't already present:

```bash
cd webapp
npx shadcn@latest add button input card table dropdown-menu dialog badge sheet skeleton separator badge form select sonner
```

### Step 5 — Add CSS keyframes for component animations

In `webapp/app/globals.css`, add these keyframes (or copy from `tokens.css`):

```css
@keyframes weapon-alert-pulse {
  0%   { box-shadow: 0 0 0 0 oklch(0.455 0.240 15 / 0.35); }
  60%  { box-shadow: 0 0 0 8px oklch(0.455 0.240 15 / 0); }
  100% { box-shadow: 0 0 0 0 oklch(0.455 0.240 15 / 0); }
}

@keyframes camera-live-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%       { opacity: 0.5; transform: scale(0.8); }
}

@keyframes row-enter {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes badge-bounce {
  0%   { transform: scale(1); }
  40%  { transform: scale(1.25); }
  70%  { transform: scale(0.92); }
  100% { transform: scale(1); }
}

@keyframes cta-ready {
  0%, 100% { box-shadow: 0 0 0 0 oklch(0.420 0.160 150 / 0.3); }
  50%       { box-shadow: 0 0 0 8px oklch(0.420 0.160 150 / 0); }
}
```

### Step 6 — Wire up the AppShell

In each authenticated route layout (e.g. `webapp/app/dashboard/layout.tsx`):

```tsx
import { AppShell } from '@/components/app-shell';
import { auth } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect('/login');

  return (
    <AppShell
      role={session.user.role}
      user={{ name: session.user.fullName, email: session.user.email }}
      pageTitle="Dashboard"
    >
      {children}
    </AppShell>
  );
}
```

### Step 7 — Dark mode toggle (optional)

The tokens support both modes via the `.dark` class on `<html>`. To enable toggling, add `next-themes` or manually toggle the class. The shadcn init script may already set this up.

---

## Design Notes for Integration Agent

1. **The sidebar is always dark**, even in light mode. This is intentional — it creates strong spatial hierarchy (dark rail → light content area).

2. **Alert escalation is strict**: weapon events use crimson, trespassing events use amber. Do not use the weapon-alert color for anything else.

3. **The notification bell is hidden for EMPLOYEE role**. The `AppShell` handles this via the `role` prop — employees don't see security alerts.

4. **The "Facial recognition demo mode" label** on the ClockInCard is required by spec §6.8 and must remain visible to FYP committee reviewers.

5. **Confidence values always use IBM Plex Mono** — this is load-bearing for the design's "machine data" aesthetic.

6. **The MJPEG img reconnect** (cache-buster + key remount) is implemented in `LiveFeedCard` per spec §13.2.

7. **The surveillance toggle hover state** switches to crimson on hover when running (confirming destructive intent) — this is intentional, not a bug.
