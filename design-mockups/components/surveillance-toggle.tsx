/**
 * SurveillanceToggle — Start/Stop pill button reflecting surveillance state.
 *
 * Usage:
 * ```tsx
 * <SurveillanceToggle
 *   running={true}
 *   onToggle={async () => {
 *     await fetch('/api/control/stop', { method: 'POST' });
 *   }}
 *   loading={false}
 * />
 * ```
 *
 * The toggle is a binary pill — color changes are intentionally instantaneous
 * (no fade) because the state is binary and should feel that way.
 * Only the icon transitions (150ms).
 */

'use client';

import React, { useState } from 'react';

interface SurveillanceToggleProps {
  running: boolean;
  /** Async callback — the component handles its own loading state */
  onToggle: () => Promise<void>;
  loading?: boolean;
  disabled?: boolean;
}

export function SurveillanceToggle({
  running,
  onToggle,
  loading: externalLoading,
  disabled,
}: SurveillanceToggleProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const isLoading = externalLoading ?? internalLoading;

  async function handleClick() {
    if (isLoading || disabled) return;
    setInternalLoading(true);
    try {
      await onToggle();
    } finally {
      setInternalLoading(false);
    }
  }

  const isRunning = running;

  const pillStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '7px 16px',
    borderRadius: 9999,
    border: 'none',
    cursor: isLoading || disabled ? 'not-allowed' : 'pointer',
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'var(--font-sans)',
    opacity: disabled ? 0.5 : 1,
    transition: 'transform 80ms ease-out',
    // Color is INSTANT — no transition — binary state should feel binary
    ...(isRunning
      ? {
          background: 'var(--success-surface)',
          color: 'var(--success)',
          border: '1px solid var(--success-border)',
        }
      : {
          background: 'var(--success)',
          color: 'white',
        }),
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled || isLoading}
      style={pillStyle}
      onMouseEnter={(e) => {
        if (!isLoading && !disabled) {
          if (isRunning) {
            (e.currentTarget as HTMLButtonElement).style.background = 'var(--weapon-alert)';
            (e.currentTarget as HTMLButtonElement).style.color = 'white';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--weapon-alert)';
          } else {
            (e.currentTarget as HTMLButtonElement).style.background = 'var(--success-hover)';
          }
        }
      }}
      onMouseLeave={(e) => {
        if (isRunning) {
          (e.currentTarget as HTMLButtonElement).style.background = 'var(--success-surface)';
          (e.currentTarget as HTMLButtonElement).style.color = 'var(--success)';
          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--success-border)';
        } else {
          (e.currentTarget as HTMLButtonElement).style.background = 'var(--success)';
          (e.currentTarget as HTMLButtonElement).style.color = 'white';
        }
      }}
      onMouseDown={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)';
      }}
      onMouseUp={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
      }}
      aria-label={isRunning ? 'Stop surveillance' : 'Start surveillance'}
    >
      {isLoading ? (
        <SpinnerIcon />
      ) : isRunning ? (
        <LiveDot />
      ) : (
        <PlayIcon />
      )}
      <span>
        {isLoading
          ? isRunning
            ? 'Stopping…'
            : 'Starting…'
          : isRunning
          ? 'Stop Surveillance'
          : 'Start Surveillance'}
      </span>
    </button>
  );
}

// ── Icons ───────────────────────────────────────────────────────

function LiveDot() {
  return (
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: 'var(--success)',
        display: 'inline-block',
        animation: 'camera-live-dot 2s linear infinite',
      }}
    />
  );
}

function PlayIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      style={{
        animation: 'spin 1s linear infinite',
      }}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
