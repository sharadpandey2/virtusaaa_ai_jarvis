import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowLeftRight,
  GitCompareArrows,
  Landmark,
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

export default function LoginDirectoryPage() {
  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-[#090D16] px-4 py-8 text-slate-100 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
            <Landmark className="h-3.5 w-3.5" />
            Zero-Trust Treasury &amp; Liquidity Control Plane
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
            Role Login <span className="text-cyan-400">Directory</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Each role has its own login page. Select your persona to open its dedicated sign-in
            page.
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {ROLE_LIST.map((role) => {
            const RoleIcon = ROLE_ICONS[role.id];
            return (
              <Link
                key={role.id}
                href={getLoginRouteForRole(role.id)}
                className="rounded-xl border border-slate-800 bg-[#111827]/70 p-4 text-left transition-all hover:border-cyan-500/60 hover:bg-[#111827]"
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
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300">
                    Login
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-100">{role.label}</p>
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
              </Link>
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
    </main>
  );
}
