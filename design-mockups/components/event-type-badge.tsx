/**
 * EventTypeBadge — weapon/trespass pill with semantic color.
 *
 * Usage:
 * ```tsx
 * // Full pill with label
 * <EventTypeBadge eventType="WEAPON" size="pill" />
 *
 * // Icon only (for notification list, compact contexts)
 * <EventTypeBadge eventType="TRESPASSING" size="icon" />
 *
 * // Label text only (for alert rows where pill is too large)
 * <EventTypeBadge eventType="WEAPON" size="label" />
 * ```
 */

import React from 'react';

type EventType = 'WEAPON' | 'TRESPASSING';
type BadgeSize = 'pill' | 'icon' | 'label';

interface EventTypeBadgeProps {
  eventType: EventType;
  size?: BadgeSize;
  /** Override className — not commonly needed */
  className?: string;
}

export function EventTypeBadge({ eventType, size = 'pill' }: EventTypeBadgeProps) {
  const isWeapon = eventType === 'WEAPON';

  if (size === 'icon') {
    return (
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 7,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isWeapon ? 'var(--weapon-alert)' : 'var(--trespass-alert-surface)',
          border: isWeapon ? 'none' : '1px solid var(--trespass-alert-border)',
          flexShrink: 0,
        }}
        title={isWeapon ? 'Weapon detected' : 'Trespassing detected'}
      >
        {isWeapon ? (
          <WeaponIcon size={12} color="white" />
        ) : (
          <TrespassIcon size={12} color="var(--trespass-alert)" />
        )}
      </div>
    );
  }

  if (size === 'label') {
    return (
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: isWeapon ? 'var(--weapon-alert)' : 'var(--trespass-alert)',
        }}
      >
        {isWeapon ? 'Weapon' : 'Trespassing'}
      </span>
    );
  }

  // pill (default)
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '3px 9px',
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 600,
        border: '1px solid',
        background: isWeapon ? 'var(--weapon-alert-surface)' : 'var(--trespass-alert-surface)',
        borderColor: isWeapon ? 'var(--weapon-alert-border)' : 'var(--trespass-alert-border)',
        color: isWeapon ? 'var(--weapon-alert)' : 'var(--trespass-alert)',
      }}
    >
      {isWeapon ? (
        <WeaponIcon size={9} color="currentColor" />
      ) : (
        <TrespassIcon size={9} color="currentColor" />
      )}
      {isWeapon ? 'Weapon' : 'Trespassing'}
    </span>
  );
}

// ── Icons ───────────────────────────────────────────────────────

function WeaponIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <line x1="12" y1="8" x2="12" y2="12" />
    </svg>
  );
}

function TrespassIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="17" y1="8" x2="23" y2="14" />
      <line x1="23" y1="8" x2="17" y2="14" />
    </svg>
  );
}
