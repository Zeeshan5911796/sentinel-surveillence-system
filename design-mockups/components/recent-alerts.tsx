/**
 * RecentAlerts — list of the last N detection events, polled every 5s.
 *
 * Usage:
 * ```tsx
 * <RecentAlerts maxItems={5} />
 * ```
 *
 * Polling is done via the dashboard heartbeat. For the MVP this component
 * manages its own interval; a production refactor would use a shared
 * React Context interval (single setInterval for bell + toggle + alerts).
 *
 * Rendered only for SHOP_OWNER and ADMIN — the AppShell hides it for EMPLOYEE.
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertRow } from './alert-row';

interface DetectionEvent {
  id: string;
  eventType: 'WEAPON' | 'TRESPASSING';
  confidence: number;
  detectedAt: string; // ISO string
  snapshotUrl?: string;
}

interface RecentAlertsProps {
  maxItems?: number;
  pollIntervalMs?: number;
}

export function RecentAlerts({ maxItems = 5, pollIntervalMs = 5000 }: RecentAlertsProps) {
  const [events, setEvents] = useState<DetectionEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchAlerts() {
      try {
        const res = await fetch(`/api/events?limit=${maxItems}&sort=detectedAt_desc`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data: { events: DetectionEvent[] } = await res.json();
        if (!cancelled) {
          setEvents(data.events);
          setLoading(false);
          setError(false);
        }
      } catch {
        if (!cancelled) {
          setLoading(false);
          setError(true);
        }
      }
    }

    fetchAlerts();
    const interval = setInterval(fetchAlerts, pollIntervalMs);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [maxItems, pollIntervalMs]);

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)' }}>
          Recent Alerts
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            padding: '2px 8px',
            borderRadius: 9999,
            background: 'var(--muted)',
            color: 'var(--muted-foreground)',
          }}
        >
          Live
        </span>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} style={{ height: 52, borderRadius: 8 }} />
            ))}
          </div>
        ) : error ? (
          <div
            style={{
              padding: '32px 20px',
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--foreground-subtle)',
            }}
          >
            Failed to load alerts
          </div>
        ) : events.length === 0 ? (
          <div
            style={{
              padding: '32px 20px',
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--foreground-subtle)',
            }}
          >
            No events detected yet
          </div>
        ) : (
          events.map((event, index) => (
            <AlertRow
              key={event.id}
              eventType={event.eventType}
              confidence={event.confidence}
              detectedAt={event.detectedAt}
              snapshotUrl={event.snapshotUrl}
              href={`/dashboard/events/${event.id}`}
              isNew={index === 0}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '10px 20px',
          borderTop: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        <Link
          href="/dashboard/events"
          style={{ fontSize: 12, fontWeight: 500, color: 'var(--primary)', textDecoration: 'none' }}
        >
          View all events →
        </Link>
      </div>
    </div>
  );
}
