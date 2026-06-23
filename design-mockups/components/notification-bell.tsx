/**
 * NotificationBell — bell icon button with unread count badge.
 * Opens a dropdown with recent notifications on click.
 *
 * Usage:
 * ```tsx
 * <NotificationBell />
 * // Polls /api/notifications/unread-count every 5s (shared with dashboard heartbeat)
 * // Rendered only for ADMIN and SHOP_OWNER — hide for EMPLOYEE at the AppShell level.
 * ```
 *
 * The unread count is derived from DetectionEvents where detectedAt > user.lastSeenAt.
 * Visiting /dashboard/notifications clears the count (sets lastSeenAt = now() server-side).
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { EventTypeBadge } from './event-type-badge';

interface Notification {
  id: string;
  eventType: 'WEAPON' | 'TRESPASSING';
  confidence: number;
  detectedAt: string; // ISO string
}

interface UnreadCountResponse {
  count: number;
  recent: Notification[];
}

interface NotificationBellProps {
  /** Override polling interval in ms. Default 5000. */
  pollIntervalMs?: number;
}

export function NotificationBell({ pollIntervalMs = 5000 }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [recent, setRecent] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [prevCount, setPrevCount] = useState(0);
  const [badgeBounce, setBadgeBounce] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Poll for unread count
  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch('/api/notifications/unread-count');
        if (!res.ok) return;
        const data: UnreadCountResponse = await res.json();
        if (!cancelled) {
          setUnreadCount((prev) => {
            if (data.count > prev) {
              // New notifications arrived — trigger badge bounce
              setBadgeBounce(true);
              setTimeout(() => setBadgeBounce(false), 200);
            }
            return data.count;
          });
          setRecent(data.recent ?? []);
        }
      } catch {
        // Network error — silently ignore, will retry next interval
      }
    }

    poll();
    const interval = setInterval(poll, pollIntervalMs);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pollIntervalMs]);

  function formatTime(iso: string): string {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH}h ago`;
    return d.toLocaleDateString();
  }

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        style={{
          position: 'relative',
          width: 36,
          height: 36,
          borderRadius: 8,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--foreground-muted)',
          transition: 'background 100ms',
        }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-raised)')}
        onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'transparent')}
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span
            aria-hidden
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              minWidth: 16,
              height: 16,
              padding: '0 3px',
              borderRadius: 9999,
              background: 'var(--weapon-alert)',
              color: 'white',
              fontSize: 9,
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: badgeBounce ? 'badge-bounce 150ms ease-out' : undefined,
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: 320,
            background: 'var(--popover)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-md)',
            zIndex: 50,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--foreground)' }}>
              Notifications
            </span>
            {unreadCount > 0 && (
              <span
                style={{
                  fontSize: 11,
                  fontFamily: 'var(--font-mono)',
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: 'var(--weapon-alert-surface)',
                  color: 'var(--weapon-alert)',
                  border: '1px solid var(--weapon-alert-border)',
                }}
              >
                {unreadCount} unread
              </span>
            )}
          </div>

          {/* Notification list */}
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {recent.length === 0 ? (
              <div
                style={{
                  padding: '32px 16px',
                  textAlign: 'center',
                  fontSize: 13,
                  color: 'var(--foreground-subtle)',
                }}
              >
                No new notifications
              </div>
            ) : (
              recent.map((n) => (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border-subtle)',
                    background:
                      n.eventType === 'WEAPON'
                        ? 'var(--weapon-alert-surface)'
                        : 'transparent',
                  }}
                >
                  <div style={{ flexShrink: 0, paddingTop: 2 }}>
                    <EventTypeBadge eventType={n.eventType} size="icon" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <EventTypeBadge eventType={n.eventType} size="pill" />
                    <p
                      style={{
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--foreground-muted)',
                        marginTop: 3,
                      }}
                    >
                      {formatTime(n.detectedAt)} · Conf: {n.confidence.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border-subtle)' }}>
            <Link
              href="/dashboard/notifications"
              onClick={() => setOpen(false)}
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--primary)',
                textDecoration: 'none',
              }}
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function BellIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
