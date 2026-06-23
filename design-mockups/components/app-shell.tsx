/**
 * AppShell — root authenticated layout
 *
 * Usage:
 * ```tsx
 * <AppShell role="SHOP_OWNER" user={{ name: 'Shop Owner', email: 'owner@demo.local' }}>
 *   <YourPageContent />
 * </AppShell>
 * ```
 *
 * The shell renders a dark sidebar (always dark, regardless of page theme),
 * a topbar, and a scrollable main content area. The sidebar and topbar
 * communicate via shared state for collapse.
 */

'use client';

import React, { useState, ReactNode } from 'react';
import { SidebarNav } from './sidebar-nav';
import { NotificationBell } from './notification-bell';
import { Separator } from '@/components/ui/separator';

export type UserRole = 'ADMIN' | 'SHOP_OWNER' | 'EMPLOYEE';

interface AppShellUser {
  name: string;
  email: string;
  initials?: string;
}

interface AppShellProps {
  role: UserRole;
  user: AppShellUser;
  pageTitle?: string;
  pageSubtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AppShell({
  role,
  user,
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const initials = user.initials ?? getInitials(user.name);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Sidebar ── */}
      <aside
        style={{
          width: collapsed ? '3.5rem' : '15rem',
          transition: 'width 200ms cubic-bezier(0.4,0,0.2,1)',
          flexShrink: 0,
          background: 'var(--sidebar-background)',
          borderRight: '1px solid var(--sidebar-border)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '0 16px',
            height: '3.5rem',
            borderBottom: '1px solid var(--sidebar-border)',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'var(--primary-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CameraIcon />
          </div>
          {!collapsed && (
            <span
              style={{
                fontWeight: 600,
                fontSize: '0.875rem',
                letterSpacing: '-0.01em',
                color: 'var(--sidebar-active-fg)',
                whiteSpace: 'nowrap',
              }}
            >
              ShopWatch
            </span>
          )}
        </div>

        {/* Nav */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 8px' }}>
          <SidebarNav role={role} collapsed={collapsed} />
        </div>

        {/* Bottom: user row + collapse toggle */}
        <div
          style={{
            borderTop: '1px solid var(--sidebar-border)',
            padding: '8px',
            flexShrink: 0,
          }}
        >
          {!collapsed && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 8px',
                borderRadius: 6,
                marginBottom: 4,
              }}
            >
              <Avatar initials={initials} size={28} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: 'var(--sidebar-foreground)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user.name}
                </p>
                <p
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--sidebar-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user.email}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: '100%',
              padding: '7px 12px',
              borderRadius: 6,
              border: 'none',
              background: 'transparent',
              color: 'var(--sidebar-muted)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              justifyContent: collapsed ? 'center' : 'flex-start',
            }}
          >
            <CollapseIcon collapsed={collapsed} />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* ── Main column ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        {/* Topbar */}
        <header
          style={{
            height: '3.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            background: 'var(--topbar-background)',
            borderBottom: '1px solid var(--topbar-border)',
            flexShrink: 0,
          }}
        >
          <div>
            {pageTitle && (
              <h2
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--foreground)',
                  margin: 0,
                }}
              >
                {pageTitle}
              </h2>
            )}
            {pageSubtitle && (
              <p
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--foreground-muted)',
                  margin: 0,
                }}
              >
                {pageSubtitle}
              </p>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {headerActions}
            {/* Notification bell — only for ADMIN and SHOP_OWNER */}
            {role !== 'EMPLOYEE' && <NotificationBell />}
            <Avatar initials={initials} size={32} />
          </div>
        </header>

        {/* Content slot */}
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            background: 'var(--background)',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

// ── Internal micro-components ───────────────────────────────────

function Avatar({ initials, size }: { initials: string; size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--primary-subtle)',
        color: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size < 30 ? 10 : 12,
        fontWeight: 600,
        flexShrink: 0,
        cursor: 'pointer',
      }}
    >
      {initials}
    </div>
  );
}

function CameraIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth={1.5} strokeLinecap="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return collapsed ? (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="M13 9l3 3-3 3" />
    </svg>
  ) : (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="M13 9l-3 3 3 3" />
    </svg>
  );
}
