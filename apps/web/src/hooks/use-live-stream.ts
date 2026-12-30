"use client";

import { useEffect, useRef } from "react";

export type LiveStreamChannel = "alerts" | "balances";

interface UseLiveStreamOptions {
  /** Fallback polling interval (ms) used only when EventSource errors or is unavailable. */
  fallbackPollMs?: number;
  /** Set false to disable connecting. */
  enabled?: boolean;
}

/**
 * Subscribes to ws-gateway Server-Sent Events (`/stream/<channel>`) with an
 * automatic polling fallback when EventSource cannot connect.
 */
export function useLiveStream(
  channel: LiveStreamChannel,
  onEvent: () => void,
  options: UseLiveStreamOptions = {},
): void {
  const { fallbackPollMs = 15000, enabled = true } = options;
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled) return;

    const baseUrl = (process.env.NEXT_PUBLIC_WS_GATEWAY_URL ?? "").replace(/\/$/, "");
    const streamUrl = `${baseUrl}/stream/${channel}`;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;
    let source: EventSource | null = null;

    const startFallback = () => {
      if (fallbackTimer !== null) return;
      fallbackTimer = setInterval(() => onEventRef.current(), fallbackPollMs);
    };

    if (typeof EventSource === "undefined") {
      startFallback();
      return () => {
        if (fallbackTimer !== null) clearInterval(fallbackTimer);
      };
    }

    try {
      source = new EventSource(streamUrl, { withCredentials: true });
      source.onmessage = () => {
        onEventRef.current();
      };
      source.onerror = () => {
        source?.close();
        source = null;
        startFallback();
      };
    } catch {
      startFallback();
    }

    return () => {
      source?.close();
      if (fallbackTimer !== null) clearInterval(fallbackTimer);
    };
  }, [channel, enabled, fallbackPollMs]);
}
