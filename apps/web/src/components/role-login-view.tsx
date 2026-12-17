"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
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
  TREASURY_ROLES,
  persistSelectedRole,
  readSandboxMode,
  setSandboxMode,
  type TreasuryRoleId,
} from "@/lib/role-access";

export const ROLE_ICONS: Record<TreasuryRoleId, typeof TrendingUp> = {
  "liquidity-manager": TrendingUp,
  "recon-analyst": GitCompareArrows,
  "settlements-specialist": ArrowLeftRight,
  "risk-controller": ShieldAlert,
};

export default function RoleLoginView({ roleId }: { roleId: TreasuryRoleId }) {
  const role = TREASURY_ROLES[roleId];
  const RoleIcon = ROLE_ICONS[roleId];
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [sandbox, setSandbox] = useState(false);

  useEffect(() => {
    persistSelectedRole(roleId);
    setSandbox(readSandboxMode());
    const handler = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      setSandbox(Boolean(custom.detail));
    };
    window.addEventListener("cash-liquidity-sandbox-change", handler);
    return () => window.removeEventListener("cash-liquidity-sandbox-change", handler);
  }, [roleId]);

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#090D16] px-4 py-8 text-slate-100 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All roles
          </Link>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Landmark className="h-3.5 w-3.5" />
              Zero-Trust Treasury &amp; Liquidity Control Plane
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#111827] text-cyan-400">
                <RoleIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-cyan-400/80">
                  {role.department}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                  {role.label} Login
                </h1>
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {role.description}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${role.badgeColor}`}
              >
                {role.shortLabel}
              </span>
              <span className="text-xs text-slate-400">{role.workspaceTitle}</span>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Key challenges
              </p>
              {role.keyChallenges.map((challenge) => (
                <p
                  key={challenge}
                  className="flex items-start gap-2 text-sm leading-snug text-amber-200/80"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400/70" />
                  {challenge}
                </p>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Permissions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded border border-slate-800 bg-[#090D16] px-2 py-0.5 font-mono text-[10px] text-slate-400"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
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
              <p className="text-xs text-slate-400">
                Sign in or provision an account for the{" "}
                <span className="font-medium text-slate-200">{role.label}</span> workspace.
              </p>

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
                <SignInForm selectedRole={roleId} roleLocked />
              ) : (
                <SignUpForm selectedRole={roleId} roleLocked />
              )}

              <div className="border-t border-slate-800 pt-4">
                <Link
                  href="/overview"
                  onClick={() => {
                    persistSelectedRole(roleId);
                    setSandboxMode(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  {sandbox ? "Continue to Overview in Sandbox Mode" : "Preview Overview in Sandbox Mode"}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
