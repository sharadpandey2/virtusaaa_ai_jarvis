"use client";

import { useEffect, useState } from "react";
import { BrainCircuit } from "lucide-react";
import { RECON_COPILOT_BRIEF } from "@/features/reconciliation/data";
import { RISK_COPILOT_BRIEF } from "@/features/risk/data";
import { SETTLEMENTS_COPILOT_BRIEF } from "@/features/settlements/data";
import { TREASURY_COPILOT_BRIEF } from "@/features/treasury/data";
import { readStoredRole, type TreasuryRoleId } from "@/lib/role-access";

const BRIEFS: Record<
  TreasuryRoleId,
  { title: string; summary: string; actions: string[] }
> = {
  "liquidity-manager": TREASURY_COPILOT_BRIEF,
  "recon-analyst": RECON_COPILOT_BRIEF,
  "settlements-specialist": SETTLEMENTS_COPILOT_BRIEF,
  "risk-controller": RISK_COPILOT_BRIEF,
};

export function CopilotBrief() {
  const [role, setRole] = useState<TreasuryRoleId>("liquidity-manager");

  useEffect(() => {
    const stored = readStoredRole();
    if (stored) setRole(stored);
  }, []);

  const brief = BRIEFS[role];

  return (
    <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <BrainCircuit className="h-4 w-4 text-sky-600" />
        <h2 className="text-sm font-semibold text-slate-900">{brief.title}</h2>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">{brief.summary}</p>
      <ul className="mt-3 space-y-1.5">
        {brief.actions.map((action) => (
          <li
            key={action}
            className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs text-slate-700"
          >
            {action}
          </li>
        ))}
      </ul>
    </section>
  );
}
