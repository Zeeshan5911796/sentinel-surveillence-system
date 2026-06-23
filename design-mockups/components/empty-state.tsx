/**
 * EmptyState — icon + heading + subtitle + optional CTA.
 *
 * Usage:
 * ```tsx
 * <EmptyState
 *   icon={<ShieldAlertIcon />}
 *   title="No events detected"
 *   subtitle="Events appear here when the detection service identifies a weapon or trespasser."
 *   action={<Button>Start surveillance</Button>}
 * />
 * ```
 *
 * Used for:
 * - Events log with no results after filter
 * - Recordings page with no clips
 * - Attendance with no records
 * - Notifications with no unread
 */

import React, { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Controls max content width. Default 'sm'. */
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 320,
  md: 440,
  lg: 560,
};

export function EmptyState({ icon, title, subtitle, action, size = 'sm' }: EmptyStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: SIZE_MAP[size] }}>
        {icon && (
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--muted)',
              margin: '0 auto 16px',
              color: 'var(--foreground-subtle)',
            }}
          >
            {icon}
          </div>
        )}
        <h3
          style={{
            fontSize: '0.9375rem',
            fontWeight: 600,
            color: 'var(--foreground)',
            margin: '0 0 8px',
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            style={{
              fontSize: '0.8125rem',
              color: 'var(--foreground-muted)',
              margin: action ? '0 0 20px' : 0,
              lineHeight: 1.6,
            }}
          >
            {subtitle}
          </p>
        )}
        {action && <div>{action}</div>}
      </div>
    </div>
  );
}

// ── Preset empty states ─────────────────────────────────────────

/** Pre-configured empty state for the events list */
export function EmptyEvents() {
  return (
    <EmptyState
      icon={<ShieldIcon />}
      title="No events detected"
      subtitle="Detection events appear here when the camera detects a weapon or trespasser. Start surveillance to begin monitoring."
    />
  );
}

/** Pre-configured empty state for recordings */
export function EmptyRecordings() {
  return (
    <EmptyState
      icon={<FilmIcon />}
      title="No recordings yet"
      subtitle="10-second clips are saved automatically when a detection event occurs. Events will appear here after the first detection."
    />
  );
}

/** Pre-configured empty state for attendance */
export function EmptyAttendance() {
  return (
    <EmptyState
      icon={<ClockIcon />}
      title="No attendance records"
      subtitle="Attendance records appear here after employees clock in for the day."
    />
  );
}

// ── Preset icons ────────────────────────────────────────────────

function ShieldIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function FilmIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <rect x="2" y="2" width="20" height="20" rx="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
