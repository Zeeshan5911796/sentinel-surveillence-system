/**
 * LiveFeedCard — MJPEG stream embed with offline state + reconnect button.
 *
 * Usage:
 * ```tsx
 * <LiveFeedCard
 *   streamUrl="http://localhost:5000/video_feed"
 *   fps={28.4}
 *   cameraOk={true}
 *   running={true}
 * />
 * ```
 *
 * Implementation notes (from spec §6.3 and §13.2):
 * - The `<img>` src includes a cache-buster `t=` param set on mount, so the browser
 *   re-establishes the MJPEG long-poll connection cleanly each mount.
 * - "Reconnect" remounts the <img> by changing the key, triggering a fresh connection.
 * - Shows a skeleton/offline placeholder when cameraOk=false or running=false.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

interface LiveFeedCardProps {
  streamUrl?: string;
  fps?: number;
  cameraOk?: boolean;
  running?: boolean;
}

const DEFAULT_STREAM_URL = 'http://localhost:5000/video_feed';

export function LiveFeedCard({
  streamUrl = DEFAULT_STREAM_URL,
  fps,
  cameraOk = true,
  running = true,
}: LiveFeedCardProps) {
  // Mount timestamp used as cache-buster for MJPEG img src
  const [mountedAt, setMountedAt] = useState<number>(() => Date.now());

  // Key forces full img remount on reconnect
  const [imgKey, setImgKey] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Reset on running/cameraOk changes
  useEffect(() => {
    setImgLoaded(false);
    setImgError(false);
    setMountedAt(Date.now());
  }, [running, cameraOk]);

  function handleReconnect() {
    setImgLoaded(false);
    setImgError(false);
    setMountedAt(Date.now());
    setImgKey((k) => k + 1);
  }

  const isOffline = !running || !cameraOk || imgError;
  const streamSrc = `${streamUrl}?t=${mountedAt}`;

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      {/* Card header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <LiveDot active={!isOffline} />
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)' }}>
            Camera Feed
          </span>
          {!isOffline && (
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
              LIVE
            </span>
          )}
          {isOffline && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 5,
                background: 'var(--muted)',
                color: 'var(--muted-foreground)',
              }}
            >
              OFFLINE
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {fps !== undefined && !isOffline && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'var(--foreground-muted)',
              }}
            >
              {fps.toFixed(1)} fps
            </span>
          )}
          <Button variant="outline" size="sm" onClick={handleReconnect}>
            Reconnect
          </Button>
        </div>
      </div>

      {/* Video area */}
      <div
        style={{
          position: 'relative',
          aspectRatio: '16/9',
          background: 'oklch(0.100 0.015 250)',
        }}
      >
        {/* Offline state */}
        {isOffline && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              background: 'oklch(0.120 0.015 250)',
            }}
          >
            <OfflineCameraIcon />
            <p style={{ fontSize: 14, color: 'oklch(0.500 0.012 250)', margin: 0 }}>
              {!running ? 'Surveillance stopped' : 'Camera offline'}
            </p>
            <p style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'oklch(0.380 0.012 250)', margin: 0 }}>
              {!running ? 'Start surveillance to view feed' : 'Check camera connection'}
            </p>
          </div>
        )}

        {/* Loading skeleton */}
        {!isOffline && !imgLoaded && (
          <div style={{ position: 'absolute', inset: 0 }}>
            <Skeleton style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          </div>
        )}

        {/* MJPEG stream */}
        {!isOffline && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={imgKey}
            src={streamSrc}
            alt="Live camera feed"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: imgLoaded ? 'block' : 'none',
            }}
          />
        )}

        {/* HUD overlay: timestamp */}
        {!isOffline && imgLoaded && (
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              left: 12,
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'oklch(0.500 0.012 250)',
              pointerEvents: 'none',
            }}
          >
            CAM-001
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────

function LiveDot({ active }: { active: boolean }) {
  return (
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: active ? 'var(--success)' : 'var(--foreground-subtle)',
        display: 'inline-block',
        animation: active ? 'camera-live-dot 2s linear infinite' : undefined,
      }}
    />
  );
}

function OfflineCameraIcon() {
  return (
    <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="oklch(0.300 0.015 250)" strokeWidth={0.75} strokeLinecap="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
      <line x1="2" y1="2" x2="22" y2="22" stroke="oklch(0.455 0.240 15)" strokeWidth={1} />
    </svg>
  );
}
