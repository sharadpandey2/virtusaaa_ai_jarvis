"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  GitFork,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ROLE_LIST,
  TREASURY_ROLES,
  getWorkspaceRouteForRole,
  persistSelectedRole,
  readSandboxMode,
  type TreasuryRoleId,
} from "@/lib/role-access";

const SLA_METRICS = [
  { label: "Ingestion Latency", target: "<30s", detail: "SWIFT MT & ISO 20022" },
  { label: "Auto-Match Rate", target: ">85%", detail: "Deterministic & rule engine" },
  { label: "Platform Uptime", target: "99.95%", detail: "Multi-broker Kafka SLA" },
];

const CAPABILITIES = [
  {
    icon: Activity,
    title: "Real-Time Ingestion & Matching",
    tag: "SWIFT MT / ISO 20022",
    description:
      "Streamlined parsing of camt.053 and MT940 statements with automated nostro break classification.",
  },
  {
    icon: BrainCircuit,
    title: "ML Anomaly & Intraday Shortfall Forecasting",
    tag: "Isolation Forest + GBDT",
    description:
      "Detect anomalous velocity spikes early and project p10/p50/p90 intraday liquidity buffers.",
  },
  {
    icon: GitFork,
    title: "Root-Cause Graph & Guardrailed GenAI Co-Pilot",
    tag: "Neo4j + pgvector RAG",
    description:
      "Trace multi-hop counterparty exposure in Neo4j and generate SOP-grounded briefings with numeric checks.",
  },
  {
    icon: ShieldCheck,
    title: "BCBS 248 Audit & Compliance",
    tag: "Tamper-Evident Ledger",
    description:
      "AES-256-GCM credential vaulting and SHA-256 hash-chained audit logs aligned to BCBS 248 controls.",
  },
];

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<TreasuryRoleId>("liquidity-manager");
  const [sandbox, setSandbox] = useState(false);

  useEffect(() => {
    setSandbox(readSandboxMode());
    const handler = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      setSandbox(Boolean(custom.detail));
    };
    window.addEventListener("cash-liquidity-sandbox-change", handler);
    return () => window.removeEventListener("cash-liquidity-sandbox-change", handler);
  }, []);

  const activeRole = TREASURY_ROLES[selectedRole];
  const workspaceRoute = getWorkspaceRouteForRole(selectedRole, sandbox);

  const handleRoleSelect = (roleId: TreasuryRoleId) => {
    setSelectedRole(roleId);
    persistSelectedRole(roleId);
  };

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#090D16] text-slate-100">
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {/* Hero & SLA Strip */}
        <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              AI-Driven Cash &amp; Liquidity Exception Management
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-5xl">
              Institutional Treasury{" "}
              <span className="text-cyan-400">Control Plane</span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Real-time cash visibility, automated nostro reconciliation, and intraday
              exception governance built for treasury, settlements, and risk teams.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/login">
                <Button
                  size="lg"
                  className="gap-2 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
                >
                  <Lock className="h-4 w-4" />
                  Sign In &amp; Select Role
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={workspaceRoute} onClick={() => persistSelectedRole(selectedRole)}>
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 border-slate-700 bg-[#111827] text-slate-100 hover:border-cyan-500/50 hover:bg-slate-800"
                >
                  Open Workspace
                  <ArrowUpRight className="h-4 w-4 text-cyan-400" />
                </Button>
              </Link>
            </div>
          </div>

          {/* SLA Targets Panel */}
          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
            {SLA_METRICS.map((sla) => (
              <div
                key={sla.label}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111827] px-5 py-4"
              >
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {sla.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{sla.detail}</p>
                </div>
                <span className="font-mono text-2xl font-bold tabular-nums text-cyan-400">
                  {sla.target}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Role Quick-Select Strip */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Role Quick-Select
              </h2>
              <p className="text-xs text-slate-400">
                Preview your operational entry point before entering the workspace.
              </p>
            </div>
            <div className="text-xs text-slate-400">
              Active entry:{" "}
              <span className="font-medium text-cyan-300">{activeRole.workspaceTitle}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_LIST.map((role) => {
              const selected = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role.id)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    selected
                      ? "border-cyan-500/60 bg-[#111827] ring-1 ring-cyan-500/30"
                      : "border-slate-800 bg-[#111827]/70 hover:border-slate-700 hover:bg-[#111827]"
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${role.badgeColor}`}
                      >
                        {role.shortLabel}
                      </span>
                      {selected && <CheckCircle2 className="h-4 w-4 text-cyan-400" />}
                    </div>
                    <p className="text-sm font-semibold text-slate-100">{role.label}</p>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {role.entryPoint}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px]">
                    <span className="font-mono tabular-nums text-slate-400">
                      {role.permissions.length} scopes
                    </span>
                    <span className="font-medium text-cyan-400">
                      /dashboard?workspace={role.workspace}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Four Core Treasury Capability Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(({ icon: Icon, title, tag, description }) => (
            <Card key={title} className="border-slate-800 bg-[#111827] text-slate-100">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#090D16] text-cyan-400">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="rounded border border-slate-700 bg-[#090D16] px-2 py-0.5 text-[10px] font-medium text-amber-300">
                    {tag}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{description}</p>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </main>
  );
}
