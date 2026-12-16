"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRightLeft,
  CheckCircle2,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RoleDefinition, TreasuryRoleId } from "@/lib/role-access";

const WORKSPACE_METRICS: Record<
  TreasuryRoleId,
  Array<{ label: string; value: string; hint: string }>
> = {
  "liquidity-manager": [
    { label: "Intraday Cash Buffer", value: "$48.20M", hint: "+4.1% vs p10 floor" },
    { label: "24h Net Flow Forecast", value: "+$6.40M", hint: "GBDT quantile model" },
    { label: "Active Nostro Accounts", value: "14", hint: "USD / EUR / GBP" },
  ],
  "recon-analyst": [
    { label: "Ingestion Latency", value: "18.4s", hint: "Target <30s SLA" },
    { label: "Auto-Match Rate", value: "91.8%", hint: "Target >85% SLA" },
    { label: "Open Matching Breaks", value: "7", hint: "Requiring analyst triage" },
  ],
  "settlements-specialist": [
    { label: "Pending Releases", value: "12", hint: "Dual-control queue" },
    { label: "Corridor Sweeps Ready", value: "3", hint: "EUR / USD corridors" },
    { label: "Next Cutoff Window", value: "02h 15m", hint: "Fedwire / TARGET2" },
  ],
  "risk-controller": [
    { label: "Anomaly Alerts", value: "4", hint: "Isolation Forest >= 0.75" },
    { label: "Graph Escalations", value: "2", hint: "Neo4j cluster signals" },
    { label: "BCBS 248 Audit Chain", value: "99.95%", hint: "SHA-256 verified" },
  ],
};

export default function Dashboard({
  user,
  role,
  isSandbox = false,
}: {
  user: { name: string | null; email: string };
  role: RoleDefinition;
  isSandbox?: boolean;
}) {
  const metrics = WORKSPACE_METRICS[role.id];

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#090D16] text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {isSandbox && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <FlaskConical className="h-4 w-4 text-amber-400" />
              Sandbox / Mock Data Mode active — showing simulated treasury metrics while gateway is offline.
            </span>
            <Link href="/login" className="font-semibold text-amber-300 underline-offset-4 hover:underline">
              Sign in with live credentials
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#111827] p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-semibold ${role.badgeColor}`}
              >
                {role.label}
              </span>
              <span className="rounded border border-slate-700 bg-[#090D16] px-2 py-0.5 font-mono text-[11px] text-slate-400">
                workspace={role.workspace}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">
              {role.workspaceTitle}
            </h1>
            <p className="text-sm text-slate-400">
              Operator:{" "}
              <span className="font-medium text-slate-200">{user.name ?? user.email}</span> (
              {user.email})
            </p>
          </div>

          <Link href="/login">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-slate-700 bg-[#090D16] text-slate-100 hover:bg-slate-800"
            >
              <ArrowRightLeft className="h-4 w-4 text-cyan-400" />
              Switch Role / Sign In
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {metrics.map((metric) => (
            <Card key={metric.label} className="border-slate-800 bg-[#111827] text-slate-100">
              <CardContent className="space-y-1 p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {metric.label}
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums text-cyan-400">
                  {metric.value}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Activity className="h-3 w-3 text-cyan-400" />
                  {metric.hint}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-slate-800 bg-[#111827] text-slate-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-slate-100">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              Verified Role Permissions &amp; Guardrails
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-400">{role.description}</p>
            <div className="flex flex-wrap gap-2">
              {role.permissions.map((perm) => (
                <span
                  key={perm}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#090D16] px-2.5 py-1 font-mono text-xs text-slate-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                  {perm}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
