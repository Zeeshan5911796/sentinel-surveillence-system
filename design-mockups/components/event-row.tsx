/**
 * EventRow — table row for the detection events log.
 *
 * Usage (inside a <Table> from shadcn):
 * ```tsx
 * <TableBody>
 *   {events.map((event) => (
 *     <EventRow
 *       key={event.id}
 *       id={event.id}
 *       eventType={event.eventType}
 *       confidence={event.confidence}
 *       detectedAt={event.detectedAt}
 *       snapshotUrl={event.snapshotUrl}
 *       emailSent={event.emailSent}
 *     />
 *   ))}
 * </TableBody>
 * ```
 */

import React from 'react';
import Link from 'next/link';
import { TableRow, TableCell } from '@/components/ui/table';
import { EventTypeBadge } from './event-type-badge';
import { ConfidenceBar } from './confidence-bar';

interface EventRowProps {
  id: string;
  eventType: 'WEAPON' | 'TRESPASSING';
  confidence: number;
  detectedAt: string; // ISO string
  snapshotUrl?: string;
  emailSent: boolean;
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function EventRow({
  id,
  eventType,
  confidence,
  detectedAt,
  snapshotUrl,
  emailSent,
}: EventRowProps) {
  const isWeapon = eventType === 'WEAPON';

  return (
    <TableRow
      style={{
        background: isWeapon ? 'var(--weapon-alert-surface)' : undefined,
        transition: 'background 80ms',
      }}
    >
      {/* Type badge */}
      <TableCell>
        <EventTypeBadge eventType={eventType} size="pill" />
      </TableCell>

      {/* Snapshot thumbnail */}
      <TableCell>
        <div
          style={{
            width: 48,
            height: 32,
            borderRadius: 5,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            background: isWeapon ? 'var(--weapon-alert-surface)' : 'var(--trespass-alert-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {snapshotUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={snapshotUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <CameraPlaceholder />
          )}
        </div>
      </TableCell>

      {/* Confidence bar */}
      <TableCell>
        <ConfidenceBar value={confidence} eventType={eventType} />
      </TableCell>

      {/* Timestamp */}
      <TableCell>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--foreground-muted)',
          }}
        >
          {formatTimestamp(detectedAt)}
        </span>
      </TableCell>

      {/* Email status */}
      <TableCell>
        {emailSent ? (
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              padding: '2px 8px',
              borderRadius: 5,
              background: 'var(--success-surface)',
              color: 'var(--success)',
              border: '1px solid var(--success-border)',
            }}
          >
            Sent
          </span>
        ) : (
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              padding: '2px 8px',
              borderRadius: 5,
              background: 'var(--trespass-alert-surface)',
              color: 'var(--trespass-alert)',
              border: '1px solid var(--trespass-alert-border)',
            }}
          >
            Failed
          </span>
        )}
      </TableCell>

      {/* Action */}
      <TableCell style={{ textAlign: 'right' }}>
        <Link
          href={`/dashboard/events/${id}`}
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--primary)',
            textDecoration: 'none',
          }}
        >
          View →
        </Link>
      </TableCell>
    </TableRow>
  );
}

function CameraPlaceholder() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--foreground-subtle)" strokeWidth={1.5} strokeLinecap="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}
