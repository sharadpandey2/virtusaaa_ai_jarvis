"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  FlaskConical,
  GitCompareArrows,
  Landmark,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { Card, CardContent } from "@/components/ui/card";
import {
  ROLE_LIST,
  getWorkspaceRouteForRole,
  persistSelectedRole,
  readSandboxMode,
  setSandboxMode,
  type TreasuryRoleId,
} from "@/lib/role-access";

const ROLE_ICONS: Record<TreasuryRoleId, typeof TrendingUp> = {
  "liquidity-manager": TrendingUp,
  "recon-analyst": GitCompareArrows,
  "settlements-specialist": ArrowLeftRight,
  "risk-controller": ShieldAlert,
};

export default function LoginPage() {
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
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

  const handleRoleSelect = (roleId: TreasuryRoleId) => {
    setSelectedRole(roleId);
    persistSelectedRole(roleId);
  };

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#090D16] px-4 py-8 text-slate-100 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Landmark className="h-3.5 w-3.5" />
              Zero-Trust Treasury &amp; Liquidity Control Plane
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
              Enterprise Login &amp;{" "}
              <span className="text-cyan-400">Role Access</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Select your persona or authenticate via Enterprise SSO. Role permissions are
              verified before you enter your workspace.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {ROLE_LIST.map((role) => {
              const isSelected = role.id === selectedRole;
              const RoleIcon = ROLE_ICONS[role.id];
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role.id)}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-cyan-500/60 bg-[#111827] ring-1 ring-cyan-500/30"
                      : "border-slate-800 bg-[#111827]/70 hover:border-slate-700 hover:bg-[#111827]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#090D16] text-cyan-400">
                        <RoleIcon className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${role.badgeColor}`}
                      >
                        {role.shortLabel}
                      </span>
                    </div>
                    {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-100">
                    {role.label}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-cyan-400/80">
                    {role.department}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {role.description}
                  </p>
                  <div className="mt-3 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Key challenges
                    </p>
                    {role.keyChallenges.map((challenge) => (
                      <p
                        key={challenge}
                        className="flex items-start gap-1.5 text-xs leading-snug text-amber-200/80"
                      >
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400/70" />
                        {challenge}
                      </p>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {role.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded border border-slate-800 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827] px-4 py-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-cyan-400" />
              7 Kafka Microservices + ML Workers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
              BCBS 248 Audit &amp; AES-256-GCM Vault
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-slate-800 bg-[#111827] text-slate-100 shadow-xl">
            <CardContent className="space-y-5 p-6 sm:p-7">
              <div className="grid grid-cols-2 rounded-lg border border-slate-800 bg-[#090D16] p-1">
                <button
                  type="button"
                  onClick={() => setAuthTab("signin")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    authTab === "signin"
                      ? "bg-[#111827] text-cyan-300 ring-1 ring-slate-700"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("signup")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    authTab === "signup"
                      ? "bg-[#111827] text-cyan-300 ring-1 ring-slate-700"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  Provision Account
                </button>
              </div>

              {authTab === "signin" ? (
                <SignInForm
                  selectedRole={selectedRole}
                  onRoleChange={handleRoleSelect}
                />
              ) : (
                <SignUpForm
                  selectedRole={selectedRole}
                  onRoleChange={handleRoleSelect}
                />
              )}

              <div className="border-t border-slate-800 pt-4">
                <Link
                  href={getWorkspaceRouteForRole(selectedRole, true)}
                  onClick={() => {
                    persistSelectedRole(selectedRole);
                    setSandboxMode(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  {sandbox ? "Continue in Sandbox / Mock Data Mode" : "Preview Workspace in Sandbox Mode"}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
