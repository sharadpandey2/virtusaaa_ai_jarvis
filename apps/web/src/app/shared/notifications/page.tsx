"use client";

import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { WORKFLOW_NOTIFICATIONS } from "@/features/workflows/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildSharedSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildSharedSeed();

const SEVERITY_STYLE: Record<string, string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  info: "border-sky-100 bg-sky-50 text-slate-700",
};

export default function NotificationsPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("shared", INITIAL_STATE);
  const readIds = state.notificationsReadIds;

  const unreadCount = WORKFLOW_NOTIFICATIONS.filter(
    (n) => !readIds.includes(n.id),
  ).length;

  const markRead = async (id: string) => {
    const result = await apply("notifications.markRead", { id });
    if (!result.ok) toast.error(result.error);
  };

  const markAllRead = async () => {
    const result = await apply("notifications.markAllRead");
    if (!result.ok) toast.error(result.error);
  };

  return (
    <AppShell
      title="Notifications"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bell className="h-4 w-4 text-sky-600" />
            Alerts &amp; Updates
            <span className="rounded-md border border-sky-100 bg-sky-50/70 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {unreadCount} unread
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              void markAllRead();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-sky-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all as read
          </button>
        </div>

        <div className="space-y-3">
          {WORKFLOW_NOTIFICATIONS.map((item) => {
            const isRead = readIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (!isRead) void markRead(item.id);
                }}
                className={`block w-full rounded-xl border p-4 text-left shadow-lg shadow-sky-100/50 backdrop-blur-sm transition-colors ${
                  isRead
                    ? "border-sky-100/70 bg-white/50 opacity-70"
                    : "border-white/80 bg-white/75 hover:border-sky-200 hover:bg-sky-50/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_STYLE[item.severity]}`}
                  >
                    {item.severity}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {item.timestampUtc}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
                <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-sky-600">
                  {item.audience}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
