/**
 * SidebarNav — collapsible nav list with active-route highlighting.
 *
 * Usage:
 * ```tsx
 * <SidebarNav role="SHOP_OWNER" collapsed={false} />
 * ```
 *
 * Uses Next.js usePathname() for active detection.
 * Nav items are defined per-role in NAV_CONFIG below.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { UserRole } from './app-shell';

// ── Nav item types ──────────────────────────────────────────────

interface NavItem {
  type: 'item';
  label: string;
  href: string;
  icon: React.ReactNode;
  /** Match this prefix for active detection (defaults to href) */
  matchPrefix?: string;
}

interface NavSection {
  type: 'section';
  label: string;
}

type NavEntry = NavItem | NavSection;

// ── Icons (Lucide-compatible SVGs) ─────────────────────────────

const Icon = {
  Grid: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
    </svg>
  ),
  ShieldAlert: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Film: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <rect x="2" y="2" width="20" height="20" rx="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" /><line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  ),
  Clock: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Users: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  List: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  User: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  HelpCircle: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
};

// ── Nav config per role ─────────────────────────────────────────

const NAV_CONFIG: Record<UserRole, NavEntry[]> = {
  ADMIN: [
    { type: 'item', label: 'Dashboard', href: '/dashboard', icon: <Icon.Grid /> },
    { type: 'item', label: 'Events', href: '/dashboard/events', icon: <Icon.ShieldAlert />, matchPrefix: '/dashboard/events' },
    { type: 'item', label: 'Recordings', href: '/dashboard/recordings', icon: <Icon.Film /> },
    { type: 'item', label: 'Attendance', href: '/dashboard/attendance', icon: <Icon.Clock /> },
    { type: 'section', label: 'Admin' },
    { type: 'item', label: 'Users', href: '/admin/users', icon: <Icon.Users />, matchPrefix: '/admin/users' },
    { type: 'item', label: 'Audit Log', href: '/admin/audit', icon: <Icon.List /> },
    { type: 'section', label: 'Account' },
    { type: 'item', label: 'Profile', href: '/me/profile', icon: <Icon.User /> },
    { type: 'item', label: 'Help', href: '/help', icon: <Icon.HelpCircle /> },
  ],
  SHOP_OWNER: [
    { type: 'item', label: 'Dashboard', href: '/dashboard', icon: <Icon.Grid /> },
    { type: 'item', label: 'Events', href: '/dashboard/events', icon: <Icon.ShieldAlert />, matchPrefix: '/dashboard/events' },
    { type: 'item', label: 'Recordings', href: '/dashboard/recordings', icon: <Icon.Film /> },
    { type: 'item', label: 'Attendance', href: '/dashboard/attendance', icon: <Icon.Clock /> },
    { type: 'section', label: 'Account' },
    { type: 'item', label: 'Profile', href: '/me/profile', icon: <Icon.User /> },
    { type: 'item', label: 'Help', href: '/help', icon: <Icon.HelpCircle /> },
  ],
  EMPLOYEE: [
    { type: 'item', label: 'My Attendance', href: '/me/attendance', icon: <Icon.Clock /> },
    { type: 'section', label: 'Account' },
    { type: 'item', label: 'Profile', href: '/me/profile', icon: <Icon.User /> },
    { type: 'item', label: 'Help', href: '/help', icon: <Icon.HelpCircle /> },
  ],
};

// ── Component ───────────────────────────────────────────────────

interface SidebarNavProps {
  role: UserRole;
  collapsed: boolean;
}

export function SidebarNav({ role, collapsed }: SidebarNavProps) {
  const pathname = usePathname();
  const entries = NAV_CONFIG[role];

  return (
    <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {entries.map((entry, i) => {
        if (entry.type === 'section') {
          if (collapsed) return null;
          return (
            <div
              key={i}
              style={{
                padding: '16px 12px 4px',
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--sidebar-muted)',
              }}
            >
              {entry.label}
            </div>
          );
        }

        const matchPath = entry.matchPrefix ?? entry.href;
        const isActive =
          entry.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(matchPath);

        return (
          <NavLink key={entry.href} item={entry} active={isActive} collapsed={collapsed} />
        );
      })}
    </nav>
  );
}

// ── NavLink ─────────────────────────────────────────────────────

function NavLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: collapsed ? '8px' : '7px 12px',
        borderRadius: 6,
        fontWeight: 500,
        fontSize: 14,
        textDecoration: 'none',
        justifyContent: collapsed ? 'center' : 'flex-start',
        color: active ? 'var(--sidebar-active-fg)' : 'var(--sidebar-foreground)',
        background: active ? 'var(--sidebar-active-bg)' : 'transparent',
        transition: 'background 120ms ease-out, color 120ms ease-out',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!active) {
          (e.currentTarget as HTMLAnchorElement).style.background = 'var(--sidebar-hover-bg)';
          (e.currentTarget as HTMLAnchorElement).style.color = 'var(--sidebar-active-fg)';
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          (e.currentTarget as HTMLAnchorElement).style.background = 'transparent';
          (e.currentTarget as HTMLAnchorElement).style.color = 'var(--sidebar-foreground)';
        }
      }}
    >
      {/* Active indicator dot */}
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: '50%',
          background: active ? 'var(--sidebar-accent)' : 'transparent',
          flexShrink: 0,
          position: 'absolute',
          left: 4,
          transition: 'background 120ms',
        }}
      />
      <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: collapsed ? 0 : 4 }}>
        {item.icon}
      </span>
      {!collapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
    </Link>
  );
}
