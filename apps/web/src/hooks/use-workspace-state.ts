"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLiveStream } from "@/hooks/use-live-stream";
import type { WorkspaceEnvelope, WorkspaceKey } from "@/lib/workspace-model";
import {
  createEmptyWorkspaceState,
  type WorkspaceStateMap,
} from "@/lib/workspace-empty";

export type WorkspaceActionResult<T> =
  | { ok: true; state: T; updatedAt: string }
  | { ok: false; error: string };

const POLL_INTERVAL_MS = 15000;

/* Shared registry so the app shell can show a loading view while the
   first database request of a page is in flight. */
const activeLoads = new Set<symbol>();
const loadListeners = new Set<() => void>();

function emitLoadChange() {
  for (const listener of loadListeners) listener();
}

export function startDataLoading(token: symbol) {
  if (activeLoads.has(token)) return;
  activeLoads.add(token);
  emitLoadChange();
}

export function stopDataLoading(token: symbol) {
  if (activeLoads.delete(token)) emitLoadChange();
}

function isDataLoading() {
  return activeLoads.size > 0;
}

function subscribeDataLoading(listener: () => void) {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

export function useInitialDataLoading(): boolean {
  return useSyncExternalStore(subscribeDataLoading, isDataLoading, () => false);
}

export function useWorkspaceState<K extends WorkspaceKey>(workspace: K) {
  type T = WorkspaceStateMap[K];
  const [state, setState] = useState<T>(() =>
    createEmptyWorkspaceState(workspace),
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const latestUpdatedAt = useRef<string | null>(null);
  const pendingRef = useRef(false);
  const loadToken = useRef<symbol | null>(null);
  if (loadToken.current === null) loadToken.current = Symbol(workspace);

  useEffect(() => {
    const token = loadToken.current!;
    startDataLoading(token);
    return () => stopDataLoading(token);
  }, []);

  useEffect(() => {
    if (!loading) stopDataLoading(loadToken.current!);
  }, [loading]);

  const acceptEnvelope = useCallback((envelope: WorkspaceEnvelope<T>) => {
    if (
      latestUpdatedAt.current &&
      envelope.updatedAt < latestUpdatedAt.current
    ) {
      return;
    }
    latestUpdatedAt.current = envelope.updatedAt;
    setState(envelope.state);
    setUpdatedAt(envelope.updatedAt);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const headers: HeadersInit = {};
      if (latestUpdatedAt.current) {
        headers["If-None-Match"] = `"${latestUpdatedAt.current}"`;
      }
      const response = await fetch(`/api/workspaces/${workspace}`, {
        cache: "no-store",
        headers,
      });
      if (response.status === 304) {
        setError(null);
        setLoading(false);
        return;
      }
      const data = (await response.json()) as
        | WorkspaceEnvelope<T>
        | { error?: string };
      if (!response.ok || !("state" in data)) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Could not load the shared workspace.",
        );
      }
      if (!pendingRef.current) {
        acceptEnvelope(data);
      }
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load the shared workspace.",
      );
    } finally {
      setLoading(false);
    }
  }, [acceptEnvelope, workspace]);

  useEffect(() => {
    void refresh();

    const onFocus = () => {
      void refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  useLiveStream(
    workspace === "risk" ? "alerts" : "balances",
    () => {
      if (!pendingRef.current && document.visibilityState === "visible") {
        void refresh();
      }
    },
    { fallbackPollMs: POLL_INTERVAL_MS },
  );

  const apply = useCallback(
    async (
      action: string,
      payload: Record<string, unknown> = {},
    ): Promise<WorkspaceActionResult<T>> => {
      pendingRef.current = true;
      setPendingAction(action);
      try {
        const response = await fetch(`/api/workspaces/${workspace}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, payload }),
        });
        const data = (await response.json()) as
          | WorkspaceEnvelope<T>
          | { error?: string };
        if (!response.ok || !("state" in data)) {
          const message =
            "error" in data && data.error
              ? data.error
              : "Could not save the change.";
          return { ok: false, error: message };
        }
        acceptEnvelope(data);
        setError(null);
        return { ok: true, state: data.state, updatedAt: data.updatedAt };
      } catch {
        return { ok: false, error: "Network error. The change was not saved." };
      } finally {
        pendingRef.current = false;
        setPendingAction(null);
      }
    },
    [acceptEnvelope, workspace],
  );

  return {
    state,
    setState,
    updatedAt,
    loading,
    error,
    pendingAction,
    refresh,
    apply,
  };
}
