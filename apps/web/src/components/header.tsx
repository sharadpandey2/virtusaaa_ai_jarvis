"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, Landmark } from "lucide-react";
import { env } from "@Cash-Liquidity/env/web";
import { readSandboxMode, setSandboxMode } from "@/lib/role-access";
import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

export default function Header() {
  const pathname = usePathname();
  const [gatewayStatus, setGatewayStatus] = useState<"checking" | "online" | "offline">(
    "checking",
  );
  const [sandbox, setSandbox] = useState(false);

  useEffect(() => {
    setSandbox(readSandboxMode());
    const onSandboxChange = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      setSandbox(Boolean(custom.detail));
    };
    window.addEventListener("cash-liquidity-sandbox-change", onSandboxChange);

    let active = true;
    const checkHealth = () => {
      fetch(`${env.NEXT_PUBLIC_SERVER_URL}/health`)
        .then((res) => {
          if (active) setGatewayStatus(res.ok ? "online" : "offline");
        })
        .catch(() => {
          if (active) setGatewayStatus("offline");
        });
    };

    checkHealth();
    const timer = window.setInterval(checkHealth, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("cash-liquidity-sandbox-change", onSandboxChange);
    };
  }, []);

  const links = [
    { to: "/", label: "Control Plane" },
    { to: "/dashboard", label: "Workspace" },
    { to: "/login", label: "Role Access" },
  ] as const;

  const toggleSandbox = () => {
    const next = !sandbox;
    setSandboxMode(next);
    setSandbox(next);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#090D16]/90 text-slate-100 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              <Landmark className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-slate-50 sm:text-base">
              Cash Liquidity
            </span>
            <span className="hidden rounded border border-slate-700 bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-cyan-300 sm:inline-block">
              Treasury OS
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {links.map(({ to, label }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  href={to}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#111827] text-cyan-300 ring-1 ring-slate-700"
                      : "text-slate-400 hover:bg-[#111827]/70 hover:text-slate-100"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Unified Gateway / Stream & Sandbox Status Control */}
          {sandbox ? (
            <button
              type="button"
              onClick={toggleSandbox}
              title="Click to exit Sandbox / Mock Data mode"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300 transition hover:bg-amber-500/25"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Sandbox Mode</span>
            </button>
          ) : gatewayStatus === "online" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span className="hidden sm:inline">Gateway &amp; Stream</span> Online
            </span>
          ) : (
            <button
              type="button"
              onClick={toggleSandbox}
              className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  gatewayStatus === "checking" ? "bg-amber-400 animate-pulse" : "bg-rose-400"
                }`}
              />
              <span>
                {gatewayStatus === "checking" ? "Checking Gateway..." : "Gateway Offline"}
              </span>
              <span className="hidden rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200 sm:inline">
                Enter Sandbox
              </span>
            </button>
          )}

          <ModeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
