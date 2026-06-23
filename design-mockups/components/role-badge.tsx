/**
 * RoleBadge — small pill for Admin / Shop Owner / Employee role display.
 *
 * Usage:
 * ```tsx
 * <RoleBadge role="ADMIN" />
 * <RoleBadge role="SHOP_OWNER" />
 * <RoleBadge role="EMPLOYEE" size="sm" />
 * ```
 */

import React from 'react';

type Role = 'ADMIN' | 'SHOP_OWNER' | 'EMPLOYEE';
type BadgeSizeVariant = 'sm' | 'md';

interface RoleBadgeProps {
  role: Role;
  size?: BadgeSizeVariant;
}

const ROLE_CONFIG: Record<Role, { label: string; bg: string; color: string; border: string }> = {
  ADMIN: {
    label: 'Admin',
    bg: 'oklch(0.860 0.022 250)',
    color: 'oklch(0.200 0.022 250)',
    border: 'oklch(0.780 0.025 250)',
  },
  SHOP_OWNER: {
    label: 'Shop Owner',
    bg: 'var(--primary-subtle)',
    color: 'var(--primary)',
    border: 'var(--primary-muted)',
  },
  EMPLOYEE: {
    label: 'Employee',
    bg: 'var(--success-surface)',
    color: 'var(--success)',
    border: 'var(--success-border)',
  },
};

// Dark mode overrides for ADMIN (slate-based)
// The primary and success tokens already handle dark mode automatically.
// ADMIN uses explicit oklch values that don't change with the theme — fine for MVP.

export function RoleBadge({ role, size = 'sm' }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: isSmall ? '2px 8px' : '4px 12px',
        borderRadius: 5,
        fontSize: isSmall ? 11 : 12,
        fontWeight: 500,
        lineHeight: 1.4,
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {config.label}
    </span>
  );
}
