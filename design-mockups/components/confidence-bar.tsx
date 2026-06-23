/**
 * ConfidenceBar — visual confidence indicator with numeric label.
 *
 * Usage:
 * ```tsx
 * <ConfidenceBar value={0.91} eventType="WEAPON" />
 * <ConfidenceBar value={0.76} eventType="TRESPASSING" showLabel />
 * <ConfidenceBar value={0.83} /> // No event type — neutral color
 * ```
 *
 * The bar width is animated on mount (CSS transition).
 * Color is derived from eventType if provided, else from confidence threshold:
 *  ≥ 0.85 → weapon crimson
 *  ≥ 0.70 → amber
 *  otherwise → neutral slate
 */

'use client';

import React, { useEffect, useState } from 'react';

interface ConfidenceBarProps {
  /** Confidence value from 0.0 to 1.0 */
  value: number;
  eventType?: 'WEAPON' | 'TRESPASSING';
  /** Show the numeric value label. Default true. */
  showLabel?: boolean;
  /** Bar width in pixels. Default 64. */
  width?: number;
}

function getBarColor(value: number, eventType?: 'WEAPON' | 'TRESPASSING'): string {
  if (eventType === 'WEAPON') return 'var(--weapon-alert-muted)';
  if (eventType === 'TRESPASSING') return 'var(--trespass-alert-muted)';
  // Threshold-based fallback
  if (value >= 0.85) return 'var(--weapon-alert-muted)';
  if (value >= 0.70) return 'var(--trespass-alert-muted)';
  return 'var(--foreground-subtle)';
}

function getTextColor(value: number, eventType?: 'WEAPON' | 'TRESPASSING'): string {
  if (eventType === 'WEAPON') return 'var(--weapon-alert)';
  if (eventType === 'TRESPASSING') return 'var(--trespass-alert)';
  if (value >= 0.85) return 'var(--weapon-alert)';
  if (value >= 0.70) return 'var(--trespass-alert)';
  return 'var(--foreground-muted)';
}

export function ConfidenceBar({
  value,
  eventType,
  showLabel = true,
  width = 64,
}: ConfidenceBarProps) {
  // Animate bar on mount
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  const clampedValue = Math.max(0, Math.min(1, value));
  const pct = Math.round(clampedValue * 100);
  const barColor = getBarColor(clampedValue, eventType);
  const textColor = getTextColor(clampedValue, eventType);

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
      {/* Track */}
      <div
        style={{
          width,
          height: 5,
          borderRadius: 3,
          background: 'var(--border)',
          overflow: 'hidden',
        }}
      >
        {/* Fill */}
        <div
          style={{
            height: '100%',
            borderRadius: 3,
            background: barColor,
            width: animated ? `${pct}%` : '0%',
            transition: 'width 400ms cubic-bezier(0,0,0.2,1)',
          }}
        />
      </div>
      {/* Label */}
      {showLabel && (
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            fontWeight: 500,
            color: textColor,
          }}
        >
          {clampedValue.toFixed(2)}
        </span>
      )}
    </div>
  );
}
