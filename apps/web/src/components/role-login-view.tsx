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
  getWorkspaceRouteForRole,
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

const ROLE_PILL: Record<TreasuryRoleId, string> = {
  "liquidity-manager": "border-sky-200 bg-sky-50 text-sky-700",
  "recon-analyst": "border-cyan-200 bg-cyan-50 text-cyan-700",
  "settlements-specialist": "border-amber-200 bg-amber-50 text-amber-700",
  "risk-controller": "border-rose-200 bg-rose-50 text-rose-700",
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
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-pink-50 text-slate-900">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-sky-300/45 blur-[140px]" />
        <div className="absolute top-[320px] -right-40 h-[420px] w-[420px] rounded-full bg-pink-300/45 blur-[120px]" />
        <div className="absolute bottom-[-160px] -left-40 h-[420px] w-[420px] rounded-full bg-sky-200/50 blur-[120px]" />
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:items-start lg:py-14">
        <div className="space-y-6 lg:col-span-7">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-sky-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All roles
          </Link>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-3 py-1 text-xs font-medium text-sky-700 shadow-sm shadow-sky-100 backdrop-blur">
              <Landmark className="h-3.5 w-3.5" />
              Zero-Trust Treasury &amp; Liquidity Control Plane
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-100 bg-white text-sky-600 shadow-md shadow-sky-100">
                <RoleIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-600">
                  {role.department}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {role.label}{" "}
                  <span className="bg-gradient-to-r from-sky-500 via-blue-400 to-pink-500 bg-clip-text text-transparent">
                    Login
                  </span>
                </h1>
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {role.description}
            </p>
          </div>

          <div className="rounded-2xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${ROLE_PILL[role.id]}`}
              >
                {role.shortLabel}
              </span>
              <span className="text-xs text-slate-500">{role.workspaceTitle}</span>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Key challenges
              </p>
              {role.keyChallenges.map((challenge) => (
                <p
                  key={challenge}
                  className="flex items-start gap-2 text-sm leading-snug text-amber-700"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  {challenge}
                </p>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Permissions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded border border-sky-100 bg-sky-50/70 px-2 py-0.5 font-mono text-[10px] text-slate-600"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/75 px-4 py-3 text-xs text-slate-600 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-sky-500" />
              7 Kafka Microservices + ML Workers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-pink-500" />
              BCBS 248 Audit &amp; AES-256-GCM Vault
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="rounded-2xl border border-white/80 bg-white/80 text-slate-900 shadow-2xl shadow-sky-200/60 ring-0 backdrop-blur-xl">
            <CardContent className="space-y-5 p-6 sm:p-7">
              <p className="text-xs text-slate-600">
                Sign in or provision an account for the{" "}
                <span className="font-medium text-slate-900">{role.label}</span> workspace.
              </p>

              <div className="grid grid-cols-2 rounded-xl border border-sky-100 bg-sky-50/60 p-1">
                <button
                  type="button"
                  onClick={() => setAuthTab("signin")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    authTab === "signin"
                      ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                      : "text-slate-500 hover:text-sky-700"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("signup")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    authTab === "signup"
                      ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                      : "text-slate-500 hover:text-sky-700"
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

              <div className="border-t border-sky-100 pt-4">
                <Link
                  href={getWorkspaceRouteForRole(roleId, true)}
                  onClick={() => {
                    persistSelectedRole(roleId);
                    setSandboxMode(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 transition hover:border-amber-300 hover:bg-amber-100"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  {sandbox
                    ? `Continue to ${role.shortLabel} Dashboard in Sandbox Mode`
                    : `Preview ${role.shortLabel} Dashboard in Sandbox Mode`}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
