"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GitBranch,
  GitCompareArrows,
  Landmark,
  Lock,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ROLE_LIST, getLoginRouteForRole, type TreasuryRoleId } from "@/lib/role-access";

const ROLE_ICONS: Record<TreasuryRoleId, typeof TrendingUp> = {
  "liquidity-manager": TrendingUp,
  "recon-analyst": GitCompareArrows,
  "settlements-specialist": ArrowLeftRight,
  "risk-controller": ShieldCheck,
};

const FEATURES = [
  {
    icon: Wallet,
    title: "Intraday Liquidity",
    description:
      "See live cash across Nostro and custody accounts. Track buffers, available liquidity, and shortfall forecasts in real time.",
    accent: "from-sky-200/70 to-transparent text-sky-600",
  },
  {
    icon: GitCompareArrows,
    title: "Nostro Reconciliation",
    description:
      "Ingest SWIFT MT and ISO 20022 feeds. Auto-match up to 85% of flows and surface breaks by monetary impact.",
    accent: "from-pink-200/70 to-transparent text-pink-600",
  },
  {
    icon: Clock,
    title: "Settlement Cut-offs",
    description:
      "Track every payment rail and market cut-off. Release payments and rebalance corridors before deadlines pass.",
    accent: "from-violet-200/70 to-transparent text-violet-600",
  },
  {
    icon: Activity,
    title: "Anomaly Detection",
    description:
      "ML models flag unusual flows early. Alerts group by incident, counterparty, and urgency so teams act faster.",
    accent: "from-rose-200/70 to-transparent text-rose-500",
  },
  {
    icon: GitBranch,
    title: "Root-Cause Graph",
    description:
      "Trace money movement across accounts, counterparties, and entities. Find the cause of a break in seconds.",
    accent: "from-fuchsia-200/70 to-transparent text-fuchsia-600",
  },
  {
    icon: BrainCircuit,
    title: "AI Copilot & Audit",
    description:
      "Ask for a liquidity briefing or draft next actions. Every decision keeps a clean BCBS 248 audit trail.",
    accent: "from-cyan-200/70 to-transparent text-cyan-600",
  },
];

const METRICS = [
  { value: "<30s", label: "Feed latency target" },
  { value: "85%", label: "Auto-match rate target" },
  { value: "24/7", label: "Intraday cash visibility" },
  { value: "BCBS 248", label: "Built-in audit trail" },
];

const WORKFLOW = [
  {
    step: "01",
    title: "Ingest",
    description: "Pull bank statements, payment rails, and ledger data through one pipeline.",
  },
  {
    step: "02",
    title: "Match",
    description: "Auto-reconcile flows and rank breaks by amount, age, and cut-off risk.",
  },
  {
    step: "03",
    title: "Forecast",
    description: "Project intraday positions and spot shortfalls hours before they hit.",
  },
  {
    step: "04",
    title: "Act",
    description: "Release payments, sweep corridors, and escalate with a full audit trail.",
  },
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-pink-50 text-slate-900">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-sky-300/45 blur-[140px]" />
        <div className="absolute top-[380px] -right-40 h-[440px] w-[440px] rounded-full bg-pink-300/45 blur-[120px]" />
        <div className="absolute top-[820px] -left-40 h-[440px] w-[440px] rounded-full bg-sky-200/50 blur-[120px]" />
        <div className="absolute top-[1400px] right-1/4 h-[420px] w-[420px] rounded-full bg-pink-200/45 blur-[130px]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,114,182,0.12) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse 85% 55% at 50% 0%, black 40%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 85% 55% at 50% 0%, black 40%, transparent 100%)",
          }}
        />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-sky-100/80 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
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

          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#platform" className="transition-colors hover:text-sky-600">
              Platform
            </a>
            <a href="#workflow" className="transition-colors hover:text-sky-600">
              How it works
            </a>
            <a href="#roles" className="transition-colors hover:text-pink-600">
              Teams
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-pink-200 transition hover:from-sky-400 hover:to-pink-400"
            >
              Open workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-7xl gap-14 px-5 pt-16 pb-20 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-24 lg:pb-28">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-3 py-1 text-xs font-medium text-sky-700 shadow-sm shadow-sky-100 backdrop-blur">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-pink-500" />
            </span>
            AI-driven treasury control plane
          </div>

          <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            See every dollar.
            <br />
            <span className="bg-gradient-to-r from-sky-500 via-blue-400 to-pink-500 bg-clip-text text-transparent">
              Act before the cut-off.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            VIRTUS AI brings intraday cash, reconciliation, settlement cut-offs, and
            liquidity risk into one calm command center. Your teams spot exceptions
            earlier, resolve them faster, and keep an audit-ready record of every move.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={"/login" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-pink-500 px-5 py-3 text-sm font-semibold text-white shadow-xl shadow-pink-200 transition hover:from-sky-400 hover:to-pink-400"
            >
              <Lock className="h-4 w-4" />
              Sign in to your workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#platform"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white/80 px-5 py-3 text-sm font-semibold text-sky-700 shadow-sm shadow-sky-100 backdrop-blur transition hover:border-sky-300 hover:bg-white"
            >
              See the platform
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
              Role-based workspaces
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-pink-500" />
              Zero-trust access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
              Audit-ready by design
            </span>
          </div>
        </div>

        {/* Product preview card */}
        <div className="relative lg:col-span-6">
          <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-sky-300/40 via-white/0 to-pink-300/40 blur-2xl" />
          <div className="relative rounded-2xl border border-white/80 bg-white/85 p-5 shadow-2xl shadow-sky-200/60 backdrop-blur-xl sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
                  Liquidity command center
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  Global USD position
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
                  $2.48B
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Total cash across 4 Nostro &amp; custody accounts
                </p>
              </div>
              <span className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 font-mono text-[11px] font-medium text-sky-700 tabular-nums">
                +3.2%
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-5 overflow-hidden rounded-xl border border-sky-100 bg-gradient-to-b from-sky-50/80 to-pink-50/60 p-3">
              <svg viewBox="0 0 420 120" className="h-28 w-full" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="heroArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#f472b6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 92 C40 88 55 70 86 74 C120 78 136 48 172 54 C205 60 220 34 256 42 C292 50 318 24 352 30 C380 35 400 18 420 14 L420 120 L0 120 Z"
                  fill="url(#heroArea)"
                />
                <path
                  d="M0 92 C40 88 55 70 86 74 C120 78 136 48 172 54 C205 60 220 34 256 42 C292 50 318 24 352 30 C380 35 400 18 420 14"
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="420" cy="14" r="4" fill="#f472b6" />
              </svg>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                <span>08:00</span>
                <span>10:00</span>
                <span>12:00</span>
                <span>14:00</span>
                <span>16:00</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3.5">
                <p className="text-[11px] text-slate-500">Available liquidity</p>
                <p className="mt-1 font-mono text-lg font-semibold text-emerald-600 tabular-nums">
                  $1.92B
                </p>
              </div>
              <div className="rounded-xl border border-pink-100 bg-pink-50/70 p-3.5">
                <p className="text-[11px] text-slate-500">Projected shortfall</p>
                <p className="mt-1 font-mono text-lg font-semibold text-amber-600 tabular-nums">
                  $84M
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {[
                { label: "SWIFT MT548 mismatch", meta: "EUR 12.4M • 38m left", tone: "bg-rose-400" },
                { label: "USD payment rail cut-off", meta: "USD 9.8M • 55m left", tone: "bg-amber-400" },
                { label: "Unmatched incoming wire", meta: "GBP 3.1M • 2h left", tone: "bg-sky-400" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-white/80 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.tone}`} />
                    <p className="truncate text-xs font-medium text-slate-700">{item.label}</p>
                  </div>
                  <p className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                    {item.meta}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-500" />
                Zero-trust access
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileSpreadsheet className="h-3.5 w-3.5 text-pink-500" />
                BCBS 248 audit trail
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics strip */}
      <section className="relative border-y border-sky-100/80 bg-white/55 backdrop-blur-sm">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 sm:px-8 lg:grid-cols-4">
          {METRICS.map((metric) => (
            <div key={metric.label} className="text-center lg:text-left">
              <p className="font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform features */}
      <section id="platform" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
            One control plane
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything your treasury desk needs, in one place.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Replace scattered spreadsheets and slow manual checks with live data,
            intelligent matching, and clear next steps.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, accent }, index) => (
            <div
              key={title}
              className="group relative overflow-hidden rounded-2xl border border-white/80 bg-white/75 p-6 shadow-lg shadow-sky-100/50 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white hover:shadow-xl hover:shadow-pink-100/60"
            >
              <div
                className={`pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br opacity-60 blur-2xl transition duration-300 group-hover:opacity-100 ${accent}`}
              />
              <span
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl border bg-white shadow-sm ${
                  index % 2 === 0
                    ? "border-sky-100 text-sky-600"
                    : "border-pink-100 text-pink-600"
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="relative mt-4 text-base font-semibold text-slate-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="relative border-y border-pink-100/80 bg-white/50 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink-600">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From raw feeds to confident action.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Each step feeds the next, so every alert comes with context and every
              resolution stays traceable.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW.map((item, index) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-white/80 bg-white/80 p-6 shadow-lg shadow-sky-100/40 backdrop-blur-sm"
              >
                <span
                  className={`font-mono text-xs font-semibold ${
                    index % 2 === 0 ? "text-sky-600" : "text-pink-600"
                  }`}
                >
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
            Built for every seat
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Each team gets its own focused workspace.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Sign in with your role and land on the tools that matter to you.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {ROLE_LIST.map((role, index) => {
            const RoleIcon = ROLE_ICONS[role.id];
            return (
              <Link
                key={role.id}
                href={getLoginRouteForRole(role.id)}
                className="group flex gap-4 rounded-2xl border border-white/80 bg-white/75 p-6 shadow-lg shadow-sky-100/40 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-pink-200 hover:bg-white hover:shadow-xl hover:shadow-pink-100/60"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white shadow-sm ${
                    index % 2 === 0
                      ? "border-sky-100 text-sky-600"
                      : "border-pink-100 text-pink-600"
                  }`}
                >
                  <RoleIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{role.label}</h3>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-700">
                      {role.department}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {role.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-pink-600 transition group-hover:text-pink-500">
                    Open workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-sky-100 via-white to-pink-100 px-6 py-14 text-center shadow-2xl shadow-pink-200/50 sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -top-24 left-1/4 h-64 w-[420px] rounded-full bg-sky-300/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-[420px] rounded-full bg-pink-300/40 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white bg-white/80 text-sky-600 shadow-md shadow-sky-100">
              <Landmark className="h-5 w-5" />
            </div>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Ready to run a calmer treasury desk?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Sign in to your role workspace. Or preview the overview with sample data
              in seconds.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={"/login" as Route}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-pink-500 px-5 py-3 text-sm font-semibold text-white shadow-xl shadow-pink-200 transition hover:from-sky-400 hover:to-pink-400"
              >
                <Lock className="h-4 w-4" />
                Sign in now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#platform"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white/80 px-5 py-3 text-sm font-semibold text-sky-700 shadow-sm shadow-sky-100 transition hover:border-sky-300 hover:bg-white"
              >
                Explore features
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-sky-100/80 bg-white/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-pink-400 text-white">
              <Landmark className="h-3 w-3" />
            </span>
            <span className="font-medium text-slate-600">VIRTUS AI</span>
            <span>— Cash &amp; Liquidity Exception Management</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3 w-3 text-pink-500" />
              Real-time exception handling
            </span>
            <Link href="/login" className="transition-colors hover:text-sky-600">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
