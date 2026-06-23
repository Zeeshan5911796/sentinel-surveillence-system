/**
 * ClockInCard — employee CTA card for clock-in/out with live time and stub label.
 *
 * Usage:
 * ```tsx
 * <ClockInCard
 *   clockedIn={false}
 *   clockInTime={null}
 *   onClockIn={async () => { await clockInAction(); }}
 *   onClockOut={async () => { await clockOutAction(); }}
 * />
 * ```
 *
 * The "Facial recognition demo mode — click to simulate" label is always visible
 * as required by spec §6.8. It's deliberately subtle (small, monospace, muted).
 *
 * State transitions:
 *   clocked-out → Clock In button (green) → clocked-in
 *   clocked-in  → Clock Out button (crimson) → clocked-out
 *
 * Second click same day is treated as clock-out (server enforces this).
 */

'use client';

import React, { useState, useEffect } from 'react';

interface ClockInCardProps {
  clockedIn: boolean;
  /** ISO string of today's clock-in time, if clocked in */
  clockInTime?: string | null;
  /** ISO string of today's clock-out time, if clocked out */
  clockOutTime?: string | null;
  onClockIn: () => Promise<void>;
  onClockOut: () => Promise<void>;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function liveClock(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function liveDate(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function ClockInCard({
  clockedIn,
  clockInTime,
  clockOutTime,
  onClockIn,
  onClockOut,
}: ClockInCardProps) {
  const [time, setTime] = useState(liveClock());
  const [loading, setLoading] = useState(false);

  // Live clock
  useEffect(() => {
    const interval = setInterval(() => setTime(liveClock()), 1000);
    return () => clearInterval(interval);
  }, []);

  async function handleCTA() {
    if (loading) return;
    setLoading(true);
    try {
      if (clockedIn) {
        await onClockOut();
      } else {
        await onClockIn();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: 32,
        textAlign: 'center',
      }}
    >
      {/* Live clock display */}
      <div
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '2.5rem',
          fontWeight: 600,
          letterSpacing: '-0.03em',
          color: 'var(--foreground)',
          lineHeight: 1,
          marginBottom: 6,
        }}
      >
        {time}
      </div>
      <p
        style={{
          fontSize: 13,
          color: 'var(--foreground-muted)',
          marginBottom: 20,
        }}
      >
        {liveDate()} · PKT
      </p>

      {/* Status pill */}
      <div style={{ marginBottom: 20 }}>
        {clockedIn ? (
          <StatusPill
            active
            label={`Clocked in${clockInTime ? ` since ${formatTime(clockInTime)}` : ''}`}
          />
        ) : clockOutTime ? (
          <StatusPill active={false} label={`Clocked out at ${formatTime(clockOutTime)}`} />
        ) : (
          <StatusPill active={false} label="Not clocked in today" />
        )}
      </div>

      {/* CTA button */}
      <button
        onClick={handleCTA}
        disabled={loading}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: '14px 40px',
          borderRadius: 12,
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontSize: 15,
          fontWeight: 700,
          fontFamily: 'var(--font-sans)',
          letterSpacing: '-0.01em',
          transition: 'transform 80ms ease-out, background 120ms',
          opacity: loading ? 0.7 : 1,
          animation: !clockedIn && !loading ? 'cta-ready 3s ease-in-out infinite' : undefined,
          ...(clockedIn
            ? { background: 'var(--weapon-alert)', color: 'white' }
            : { background: 'var(--success)', color: 'white' }),
        }}
        onMouseEnter={(e) => {
          if (!loading) {
            (e.currentTarget as HTMLButtonElement).style.background = clockedIn
              ? 'var(--weapon-alert-hover)'
              : 'var(--success-hover)';
          }
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = clockedIn
            ? 'var(--weapon-alert)'
            : 'var(--success)';
        }}
        onMouseDown={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)'; }}
        onMouseUp={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
      >
        {loading ? (
          <SpinnerIcon />
        ) : clockedIn ? (
          <ClockIcon />
        ) : (
          <ClockIcon />
        )}
        <span>
          {loading ? (clockedIn ? 'Clocking out…' : 'Clocking in…') : clockedIn ? 'Clock Out' : 'Clock In'}
        </span>
      </button>

      {/* Demo mode label — required by spec §6.8, deliberately subtle */}
      <p
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--foreground-subtle)',
          marginTop: 14,
          marginBottom: 0,
        }}
      >
        Facial recognition demo mode — click to simulate
      </p>

      {/* Today's record summary */}
      {(clockInTime || clockOutTime) && (
        <div
          style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 16,
          }}
        >
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--foreground-muted)', marginBottom: 4 }}>Clock In</p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 600, color: 'var(--success)', margin: 0 }}>
              {clockInTime ? formatTime(clockInTime) : '—'}
            </p>
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--foreground-muted)', marginBottom: 4 }}>Clock Out</p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 600, color: 'var(--foreground-muted)', margin: 0 }}>
              {clockOutTime ? formatTime(clockOutTime) : '—'}
            </p>
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--foreground-muted)', marginBottom: 4 }}>Duration</p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>
              {clockInTime && !clockOutTime ? 'Active' : clockInTime && clockOutTime ? calcDuration(clockInTime, clockOutTime) : '—'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function calcDuration(clockIn: string, clockOut: string): string {
  const diffMs = new Date(clockOut).getTime() - new Date(clockIn).getTime();
  const totalMin = Math.floor(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${m}m`;
}

// ── Sub-components ──────────────────────────────────────────────

function StatusPill({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        padding: '6px 14px',
        borderRadius: 9999,
        fontSize: 13,
        fontWeight: 500,
        border: '1px solid',
        ...(active
          ? {
              background: 'var(--success-surface)',
              color: 'var(--success)',
              borderColor: 'var(--success-border)',
            }
          : {
              background: 'var(--muted)',
              color: 'var(--muted-foreground)',
              borderColor: 'var(--border)',
            }),
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: active ? 'var(--success)' : 'var(--foreground-subtle)',
          display: 'inline-block',
        }}
      />
      {label}
    </span>
  );
}

function ClockIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
