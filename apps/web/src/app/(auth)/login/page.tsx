import Link from "next/link";
import type { Route } from "next";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowLeftRight,
  GitCompareArrows,
  Landmark,
  Settings,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { ROLE_LIST, getLoginRouteForRole, type TreasuryRoleId } from "@/lib/role-access";

const ROLE_ICONS: Record<TreasuryRoleId, typeof TrendingUp> = {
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

export default function LoginDirectoryPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-pink-50 text-slate-900">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-sky-300/45 blur-[140px]" />
        <div className="absolute top-[320px] -right-40 h-[420px] w-[420px] rounded-full bg-pink-300/45 blur-[120px]" />
        <div className="absolute bottom-[-160px] -left-40 h-[420px] w-[420px] rounded-full bg-sky-200/50 blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-sky-100/80 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href={"/" as Route} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-lg shadow-sky-200">
              <Landmark className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-slate-900">VIRTUS AI</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
                Cash &amp; Liquidity
              </p>
            </div>
          </Link>
          <Link
            href={"/" as Route}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-sky-600"
          >
            Back to home
          </Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 lg:py-14">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-3 py-1 text-xs font-medium text-sky-700 shadow-sm shadow-sky-100 backdrop-blur">
            <Landmark className="h-3.5 w-3.5" />
            Zero-Trust Treasury &amp; Liquidity Control Plane
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Role Login{" "}
            <span className="bg-gradient-to-r from-sky-500 via-blue-400 to-pink-500 bg-clip-text text-transparent">
              Directory
            </span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Each role has its own login page. Select your persona to open its dedicated sign-in
            page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ROLE_LIST.map((role, index) => {
            const RoleIcon = ROLE_ICONS[role.id];
            return (
              <Link
                key={role.id}
                href={getLoginRouteForRole(role.id)}
                className="group rounded-2xl border border-white/80 bg-white/75 p-5 text-left shadow-lg shadow-sky-100/50 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-pink-200 hover:bg-white hover:shadow-xl hover:shadow-pink-100/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border bg-white shadow-sm ${
                        index % 2 === 0
                          ? "border-sky-100 text-sky-600"
                          : "border-pink-100 text-pink-600"
                      }`}
                    >
                      <RoleIcon className="h-4 w-4" />
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${ROLE_PILL[role.id]}`}
                    >
                      {role.shortLabel}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 transition group-hover:text-pink-600">
                    Login
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-3 text-base font-semibold text-slate-900">{role.label}</p>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-sky-600">
                  {role.department}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{role.description}</p>
                <div className="mt-3 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Key challenges
                  </p>
                  {role.keyChallenges.map((challenge) => (
                    <p
                      key={challenge}
                      className="flex items-start gap-1.5 text-xs leading-snug text-amber-700"
                    >
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                      {challenge}
                    </p>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>

        <div className="flex justify-center">
          <Link
            href={"/login/admin" as Route}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-pink-600"
          >
            <Settings className="h-3.5 w-3.5" />
            Administrator access
          </Link>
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
    </main>
  );
}
