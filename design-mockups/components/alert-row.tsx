/**
 * AlertRow — single alert in the RecentAlerts list.
 *
 * Usage:
 * ```tsx
 * <AlertRow
 *   eventType="WEAPON"
 *   confidence={0.91}
 *   detectedAt="2026-05-15T14:22:08Z"
 *   snapshotUrl="/uploads/evt-001/snapshot.jpg"
 *   href="/dashboard/events/evt-001"
 *   isNew={true}
 * />
 * ```
 *
 * WEAPON rows get a single box-shadow pulse animation on mount (per spec).
 * Not a loop — that would be anxiety-inducing.
 */

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { EventTypeBadge } from './event-type-badge';

interface AlertRowProps {
  eventType: 'WEAPON' | 'TRESPASSING';
  confidence: number;
  detectedAt: string; // ISO string
  snapshotUrl?: string;
  href?: string;
  /** If true, triggers the single-pulse entrance animation */
  isNew?: boolean;
}

function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  // Show date if older than 1 day
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) +
    ' · ' +
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function AlertRow({
  eventType,
  confidence,
  detectedAt,
  snapshotUrl,
  href,
  isNew,
}: AlertRowProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Small delay so the animation is visible after mount
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const isWeapon = eventType === 'WEAPON';

  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    textDecoration: 'none',
    color: 'inherit',
    transition: 'background 80ms ease-out',
    animation: mounted && isNew ? 'row-enter 200ms cubic-bezier(0,0,0.2,1) both' : undefined,
    ...(isWeapon && isNew
      ? {
          background: 'var(--weapon-alert-surface)',
          animation: mounted
            ? 'weapon-alert-pulse 600ms cubic-bezier(0,0,0.2,1) 1, row-enter 200ms cubic-bezier(0,0,0.2,1) both'
            : undefined,
        }
      : {}),
  };

  const inner = (
    <>
      {/* Type icon box */}
      <div
        style={{
          flexShrink: 0,
          width: 32,
          height: 32,
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
          background: isWeapon ? 'var(--weapon-alert)' : 'var(--trespass-alert-surface)',
          border: isWeapon ? 'none' : '1px solid var(--trespass-alert-border)',
        }}
      >
        {isWeapon ? (
          <WeaponIcon color="white" />
        ) : (
          <TrespassIcon color="var(--trespass-alert)" />
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <EventTypeBadge eventType={eventType} size="label" />
          {/* Confidence pill */}
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 4,
              background: isWeapon ? 'var(--weapon-alert)' : 'var(--trespass-alert-surface)',
              color: isWeapon ? 'white' : 'var(--trespass-alert)',
              border: isWeapon ? 'none' : '1px solid var(--trespass-alert-border)',
            }}
          >
            {confidence.toFixed(2)}
          </span>
        </div>
        <p
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--foreground-muted)',
            margin: 0,
          }}
        >
          {formatRelativeTime(detectedAt)}
        </p>
      </div>

      {/* Thumbnail */}
      {snapshotUrl && (
        <div
          style={{
            width: 40,
            height: 28,
            borderRadius: 5,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            flexShrink: 0,
            background: 'var(--muted)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={snapshotUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        style={rowStyle}
        onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = isWeapon ? 'var(--weapon-alert-surface)' : 'var(--surface-raised)')}
        onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = isWeapon && isNew ? 'var(--weapon-alert-surface)' : 'transparent')}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div style={rowStyle}>
      {inner}
    </div>
  );
}

// ── Icons ───────────────────────────────────────────────────────

function WeaponIcon({ color }: { color: string }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function TrespassIcon({ color }: { color: string }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="17" y1="8" x2="23" y2="14" />
      <line x1="23" y1="8" x2="17" y2="14" />
    </svg>
  );
}
