"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkspaceEnvelope, WorkspaceKey } from "@/lib/workspace-model";

export type WorkspaceActionResult<T> =
  | { ok: true; state: T; updatedAt: string }
  | { ok: false; error: string };

const POLL_INTERVAL_MS = 15000;

export function useWorkspaceState<T>(
  workspace: WorkspaceKey,
  fallback: T,
) {
  const [state, setState] = useState<T>(fallback);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const latestUpdatedAt = useRef<string | null>(null);
  const pendingRef = useRef(false);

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
    const timer = window.setInterval(() => {
      if (!pendingRef.current && document.visibilityState === "visible") {
        void refresh();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    };
  }, [refresh]);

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
