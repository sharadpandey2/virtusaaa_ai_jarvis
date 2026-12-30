"use client";

import type { TreasuryRoleId } from "@/lib/role-access";

export interface CrossRoleEvent {
  id: string;
  from: TreasuryRoleId;
  to: TreasuryRoleId | "all";
  type: "funding" | "break" | "settlement" | "escalation" | "sweep" | "sync";
  title: string;
  detail: string;
  amount?: number;
  currency?: string;
  createdAt: string;
}

const STORAGE_KEY = "virtus_cross_role_events";
const CHANNEL_NAME = "virtus_cross_role_bus";
const MAX_EVENTS = 20;

export function readRoleEvents(): CrossRoleEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function emitRoleEvent(
  event: Omit<CrossRoleEvent, "id" | "createdAt">,
): CrossRoleEvent {
  const full: CrossRoleEvent = {
    ...event,
    id: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    const next = [full, ...readRoleEvents()].slice(0, MAX_EVENTS);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    try {
      if ("BroadcastChannel" in window) {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage(full);
        channel.close();
      }
    } catch {
      // ignore BroadcastChannel failures
    }
    window.dispatchEvent(new CustomEvent(CHANNEL_NAME, { detail: full }));
  }

  return full;
}

export function subscribeRoleEvents(
  listener: (event: CrossRoleEvent) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<CrossRoleEvent>).detail;
    if (detail) listener(detail);
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      const latest = readRoleEvents()[0];
      if (latest) listener(latest);
    }
  };

  window.addEventListener(CHANNEL_NAME, onCustom);
  window.addEventListener("storage", onStorage);

  let channel: BroadcastChannel | null = null;
  if ("BroadcastChannel" in window) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (msg) => {
        if (msg.data) listener(msg.data as CrossRoleEvent);
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener(CHANNEL_NAME, onCustom);
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
}
