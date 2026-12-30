import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import {
  getOrSeedWorkspace,
  mutateWorkspace,
  type WorkspaceSnapshot,
} from "@Cash-Liquidity/db/workspace-store";
import {
  mutateDomainWorkspace,
  readDomainWorkspace,
} from "@Cash-Liquidity/db/workspace-domain-store";
import {
  allNotificationIds,
  buildLiquiditySeed,
  buildReconciliationSeed,
  buildRiskSeed,
  buildSettlementsSeed,
  buildSharedSeed,
  isWorkspaceKey,
  type ExceptionAction,
  type LiquidityState,
  type ReconciliationState,
  type ResolutionAction,
  type RiskState,
  type SettlementsState,
  type SharedState,
  type WorkspaceKey,
} from "@/lib/workspace-model";
import type { AuditReviewEvent } from "@/features/risk/governance-data";
import { publishOperatorFeedback } from "@/lib/kafka-producer";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export class WorkspaceActionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "WorkspaceActionError";
  }
}

export interface WorkspaceActor {
  id: string;
  email: string;
  label: string;
  role: string;
  approverId: string;
}

const idPayload = z.object({ id: z.string().min(1) });
const queuePriorityPayload = z.object({
  id: z.string().min(1),
  priority: z.boolean(),
});
const failureStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["new", "triage", "escalated", "resolved"]),
});
const dispositionTeamSchema = z.enum(["Treasury", "Cash Reconciliation"]);
const dispositionDecidePayload = z.object({
  id: z.string().min(1),
  kind: z.enum(["True Break", "Benign Delay"]),
  team: dispositionTeamSchema,
});
const dispositionEscalatePayload = z.object({
  id: z.string().min(1),
  team: dispositionTeamSchema,
});
const dispositionReroutePayload = z.object({
  id: z.string().min(1),
  team: dispositionTeamSchema,
});
const reasonCodePayload = z.object({
  id: z.string().min(1),
  reasonCode: z.string(),
});
const patternStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["proposed", "applied", "rejected"]),
});
const paymentStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["queued", "validated", "released", "held"]),
});
const sweepStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["ready", "scheduled", "executed"]),
});
const policyApprovePayload = z.object({ policyId: z.string().min(1) });
const modelGatePayload = z.object({
  modelVersion: z.string().min(1),
  gateStatus: z.enum(["approved", "blocked", "pending_review"]),
});
const reconcilePayload = z.object({
  snapshotId: z.string().min(1),
  timeUtc: z.string().min(1),
  account: z.string().min(1),
});
const packExportPayload = z.object({ packId: z.string().min(1) });
const auditVerifyPayload = z.object({ eventId: z.string().min(1) });
const escalationDecidePayload = z.object({
  id: z.string().min(1),
  status: z.enum(["approved", "rejected", "waiver_granted"]),
});
const complianceStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["compliant", "attention", "breach"]),
});
const fundingDecisionPayload = z.object({
  id: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
  confirmed: z
    .boolean()
    .refine((value) => value === true, {
      message: "Confirm the decision before you sign off.",
    }),
});
const acknowledgementPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["acknowledged", "escalated"]),
});
const resubmissionStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["resubmitted", "cleared"]),
});
const breakStatusPayload = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "suppressed"]),
});
const resolutionCreatePayload = z.object({
  breakId: z.string().min(1),
  action: z.enum(["match", "partial", "split", "adjustment", "write-off"]),
  amount: z.string().optional(),
  note: z.string().trim().min(1, "Add a short note before you confirm this action."),
  candidateRef: z.string().optional(),
});
const feedbackRecordPayload = z.object({
  breakId: z.string().min(1),
  modelSuggestion: z.string().trim().min(1, "Enter the model suggestion."),
  analystDecision: z.string().trim().min(1, "Enter the analyst decision."),
  outcome: z.enum(["accepted", "modified", "rejected"]),
  note: z.string().optional(),
});
const retrainingApprovePayload = z.object({ id: z.string().min(1) });
const draftPayload = z.object({
  draftId: z.string().min(1),
  body: z.string(),
});
const exceptionDecidePayload = z.object({
  id: z.string().min(1),
  action: z.enum(["accepted", "modified", "rejected"]),
  note: z.string().optional(),
});
const briefingCitationPayload = z.object({
  sop_id: z.string().min(1),
  title: z.string(),
  excerpt: z.string(),
  similarity: z.number(),
  source: z.string(),
});
const briefingSavePayload = z.object({
  briefing_id: z.string().min(1),
  query: z.string().trim().min(1),
  briefing: z.string().min(1),
  citations: z.array(briefingCitationPayload).max(10),
  numeric_verification: z.object({
    passed: z.boolean(),
    verified_numbers: z.array(z.number()),
    ungrounded_numbers: z.array(z.number()),
    policy_action: z.string(),
  }),
  model_name: z.string(),
  guardrail_passed: z.boolean(),
  latency_ms: z.number(),
  saved_at: z.string().min(1),
});

const REQUIRED_WORKSPACE_ROLE: Record<WorkspaceKey, string | null> = {
  settlements: "settlements-specialist",
  risk: "risk-controller",
  liquidity: "liquidity-manager",
  reconciliation: "recon-analyst",
  shared: null,
};

const RESOLUTION_LABEL: Record<ResolutionAction, string> = {
  match: "Confirm Match",
  partial: "Partial Match",
  split: "Split",
  adjustment: "Adjustment",
  "write-off": "Write-off",
};

const EXCEPTION_STATUS: Record<ExceptionAction, "resolved" | "in_review" | "escalated"> = {
  accepted: "resolved",
  modified: "in_review",
  rejected: "escalated",
};

function parse<T>(schema: z.ZodType<T>, payload: unknown): T {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new WorkspaceActionError(
      400,
      result.error.issues[0]?.message ?? "Invalid action payload",
    );
  }
  return result.data;
}

function formatUtcTime(date = new Date()): string {
  return `${date.toISOString().slice(11, 19)} UTC`;
}

function nextAuditEventId(events: AuditReviewEvent[]): string {
  let max = 9100;
  for (const event of events) {
    const match = /^EVT-(\d+)$/.exec(event.id);
    if (match?.[1]) max = Math.max(max, Number(match[1]));
  }
  return `EVT-${max + 1}`;
}

function makeLogHash(): string {
  return `${randomBytes(2).toString("hex")}…${randomBytes(2).toString("hex")}`;
}

interface AuditSeed {
  actor: string;
  action: string;
  resource: string;
  policyId: string;
  approverId: string;
  citationIds: string[];
  sodOk?: boolean;
}

function appendAuditEvent(state: RiskState, seed: AuditSeed): AuditReviewEvent {
  const event: AuditReviewEvent = {
    id: nextAuditEventId(state.auditEvents),
    timeUtc: formatUtcTime(),
    actor: seed.actor,
    actorType: "human",
    action: seed.action,
    resource: seed.resource,
    policyId: seed.policyId,
    approverId: seed.approverId,
    immutableLogHash: makeLogHash(),
    citationIds: seed.citationIds,
    fundsMovement: false,
    llmInitiated: false,
    rbacOk: true,
    sodOk: seed.sodOk ?? true,
    tokenized: true,
  };
  state.auditEvents = [event, ...state.auditEvents];
  return event;
}

function policyForDisposition(anomalyType: string): string {
  if (anomalyType === "Duplicate") return "POL-CON-022";
  if (anomalyType === "Partial Settlement") return "POL-OVD-014";
  return "POL-SLA-007";
}

function policyForPattern(proposedChange: string): string {
  if (proposedChange === "Matching tolerance") return "POL-TIER-004";
  if (proposedChange === "Retraining dataset") return "POL-CON-022";
  return "POL-SLA-007";
}

function parsePatternMinutes(value: string): number | null {
  const match = /(\d+)\s*min/i.exec(value);
  return match?.[1] ? Number(match[1]) : null;
}

function nextFundingAuditId(audit: LiquidityState["fundingAudit"]): string {
  let max = 1000;
  for (const entry of audit) {
    const match = /^FA-(\d+)$/.exec(entry.id);
    if (match?.[1]) max = Math.max(max, Number(match[1]));
  }
  return `FA-${max + 1}`;
}

function hashAuditEntry(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex");
  return `${hex.slice(0, 12)}...${hex.slice(-12)}`;
}

function assertDraft(state: ReconciliationState, draftId: string): void {
  const known = state.breakQueue.some(
    (item) =>
      draftId === `inquiry-${item.id}` || draftId === `escalation-${item.id}`,
  );
  if (!known) {
    throw new WorkspaceActionError(404, `Draft ${draftId} was not found.`);
  }
}

function withSettlementDefaults(state: SettlementsState): SettlementsState {
  const seed = buildSettlementsSeed();
  return {
    ...seed,
    ...state,
    releases: state.releases ?? seed.releases,
    payments: state.payments ?? seed.payments,
    sweeps: state.sweeps ?? seed.sweeps,
  };
}

export async function readWorkspaceState(
  workspace: WorkspaceKey,
): Promise<WorkspaceSnapshot<unknown>> {
  if (workspace === "settlements") {
    return readDomainWorkspace("settlements", buildSettlementsSeed());
  }
  if (workspace === "risk") {
    return readDomainWorkspace("risk", buildRiskSeed());
  }
  if (workspace === "liquidity") {
    return readDomainWorkspace("liquidity", buildLiquiditySeed());
  }
  if (workspace === "reconciliation") {
    return readDomainWorkspace("reconciliation", buildReconciliationSeed());
  }
  return getOrSeedWorkspace("shared", buildSharedSeed());
}

async function runSettlementsAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<SettlementsState>> {
  switch (action) {
    case "releases.approve": {
      const { id } = parse(idPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        state.releases ??= buildSettlementsSeed().releases;
        const release = state.releases.find((item) => item.id === id);
        if (!release) {
          throw new WorkspaceActionError(404, `Release ${id} was not found.`);
        }
        if (release.status !== "pending_dual_control") {
          throw new WorkspaceActionError(409, `Release ${id} is already ${release.status}.`);
        }
        release.status = "released";
        return state;
      });
      const release = snapshot.state.releases.find((item) => item.id === id);
      if (release) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Approved dual-control release ${id} on ${release.rail}`,
            resource: `${id} / ${release.counterparty}`,
            policyId: "POL-SLA-007",
            approverId: actor.approverId,
            citationIds: [id, release.rail],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "queue.setPriority": {
      const { id, priority } = parse(queuePriorityPayload, payload);
      return mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        if (!state.queue.some((item) => item.id === id)) {
          throw new WorkspaceActionError(404, `Queue item ${id} was not found.`);
        }
        const ids = new Set(state.flaggedQueueIds);
        if (priority) ids.add(id);
        else ids.delete(id);
        state.flaggedQueueIds = [...ids];
        return state;
      });
    }

    case "failures.setStatus": {
      const { id, status } = parse(failureStatusPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const failure = state.failures.find((item) => item.id === id);
        if (!failure) {
          throw new WorkspaceActionError(404, `Upstream failure ${id} was not found.`);
        }
        failure.status = status;
        return state;
      });
      const failure = snapshot.state.failures.find((item) => item.id === id);
      if (failure) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Set upstream failure ${id} to ${status}`,
            resource: `${id} / ${failure.reference}`,
            policyId: "POL-SLA-007",
            approverId: actor.approverId,
            citationIds: [id, failure.reference],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "dispositions.decide": {
      const { id, kind, team } = parse(dispositionDecidePayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const item = state.dispositions.find((entry) => entry.id === id);
        if (!item) {
          throw new WorkspaceActionError(404, `Disposition item ${id} was not found.`);
        }
        item.status = kind === "True Break" ? "true_break" : "benign_delay";
        item.assignedTeam = team;
        return state;
      });
      await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        appendAuditEvent(risk, {
          actor: actor.email,
          action: `Marked ${id} as ${kind} and routed to ${team}`,
          resource: id,
          policyId: "POL-CON-022",
          approverId: actor.approverId,
          citationIds: [id],
        });
        return risk;
      });
      return snapshot;
    }

    case "dispositions.reroute": {
      const { id, team } = parse(dispositionReroutePayload, payload);
      return mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const item = state.dispositions.find((entry) => entry.id === id);
        if (!item) {
          throw new WorkspaceActionError(404, `Disposition item ${id} was not found.`);
        }
        item.assignedTeam = team;
        return state;
      });
    }

    case "dispositions.escalate": {
      const { id, team } = parse(dispositionEscalatePayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const item = state.dispositions.find((entry) => entry.id === id);
        if (!item) {
          throw new WorkspaceActionError(404, `Disposition item ${id} was not found.`);
        }
        item.status = "escalated";
        item.assignedTeam = team;
        return state;
      });
      const item = snapshot.state.dispositions.find((entry) => entry.id === id);
      if (item) {
        const escalationId = `ESC-${item.id}`;
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          if (!risk.escalations.some((entry) => entry.id === escalationId)) {
            risk.escalations = [
              {
                id: escalationId,
                title: `${item.id} ${item.anomalyType} escalated — ${item.counterparty}`,
                routedFrom: "Settlements",
                category: "High-severity",
                policyId: policyForDisposition(item.anomalyType),
                limitBreachPct: 0,
                amount: item.amount,
                currency: item.currency,
                requestedBy: "Treasury Operations Specialist",
                detail: item.modelReason,
                status: "pending",
                approverId: null,
              },
              ...risk.escalations,
            ];
          }
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Escalated ${id} (${item.anomalyType}) to Risk Controller`,
            resource: `${id} / ${escalationId}`,
            policyId: policyForDisposition(item.anomalyType),
            approverId: actor.approverId,
            citationIds: [id, escalationId],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "remediations.submit": {
      const { id } = parse(idPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const actionItem = state.remediations.find((entry) => entry.id === id);
        if (!actionItem) {
          throw new WorkspaceActionError(404, `Remediation ${id} was not found.`);
        }
        if (actionItem.status !== "draft") {
          throw new WorkspaceActionError(409, `${id} is not in draft.`);
        }
        actionItem.status = "awaiting_first_signoff";
        return state;
      });
      const actionItem = snapshot.state.remediations.find((entry) => entry.id === id);
      if (actionItem) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Submitted remediation ${id} for approval`,
            resource: `${id} / ${actionItem.reference}`,
            policyId: "POL-OVD-014",
            approverId: actor.approverId,
            citationIds: [id],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "remediations.firstSignoff": {
      const { id } = parse(idPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const actionItem = state.remediations.find((entry) => entry.id === id);
        if (!actionItem) {
          throw new WorkspaceActionError(404, `Remediation ${id} was not found.`);
        }
        if (actionItem.status !== "awaiting_first_signoff") {
          throw new WorkspaceActionError(409, `${id} is not awaiting a first sign-off.`);
        }
        actionItem.firstSigner = actor.label;
        actionItem.firstSignerId = actor.id;
        actionItem.status = "awaiting_second_signoff";
        return state;
      });
      const actionItem = snapshot.state.remediations.find((entry) => entry.id === id);
      if (actionItem) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Recorded first sign-off on remediation ${id}`,
            resource: `${id} / ${actionItem.reference}`,
            policyId: "POL-OVD-014",
            approverId: actor.approverId,
            citationIds: [id],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "remediations.secondSignoff": {
      const { id } = parse(idPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const actionItem = state.remediations.find((entry) => entry.id === id);
        if (!actionItem) {
          throw new WorkspaceActionError(404, `Remediation ${id} was not found.`);
        }
        if (actionItem.status !== "awaiting_second_signoff") {
          throw new WorkspaceActionError(409, `${id} is not awaiting a second sign-off.`);
        }
        const firstSignerIdentity = (
          actionItem.firstSignerId ??
          actionItem.firstSigner ??
          ""
        ).trim();
        if (!firstSignerIdentity) {
          throw new WorkspaceActionError(
            409,
            "The first sign-off is missing. Record the first sign-off first.",
          );
        }
        if (
          firstSignerIdentity === actor.id ||
          actionItem.firstSignerId === actor.id ||
          actionItem.firstSigner === actor.label ||
          actionItem.firstSigner === actor.email
        ) {
          throw new WorkspaceActionError(
            409,
            "Dual sign-off requires two different authorised signers. The first signer cannot give the second sign-off.",
          );
        }
        actionItem.secondSigner = actor.label;
        actionItem.secondSignerId = actor.id;
        actionItem.status = "ready_for_handoff";
        return state;
      });
      const actionItem = snapshot.state.remediations.find((entry) => entry.id === id);
      if (actionItem) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Recorded authorised second sign-off on ${id}`,
            resource: `${id} / ${actionItem.reference}`,
            policyId: "POL-OVD-014",
            approverId: actor.approverId,
            citationIds: [id],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "evidence.validate": {
      const { id } = parse(idPayload, payload);
      return mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const claim = state.evidenceClaims.find((entry) => entry.id === id);
        if (!claim) {
          throw new WorkspaceActionError(404, `Evidence claim ${id} was not found.`);
        }
        const allMatch = claim.references.every((reference) => reference.matchesClaim);
        claim.status = allMatch ? "verified" : "discrepancy";
        return state;
      });
    }

    case "evidence.setReasonCode": {
      const { id, reasonCode } = parse(reasonCodePayload, payload);
      return mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const claim = state.evidenceClaims.find((entry) => entry.id === id);
        if (!claim) {
          throw new WorkspaceActionError(404, `Evidence claim ${id} was not found.`);
        }
        claim.reasonCode = reasonCode || null;
        return state;
      });
    }

    case "evidence.recordResolution": {
      const { id } = parse(idPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const claim = state.evidenceClaims.find((entry) => entry.id === id);
        if (!claim) {
          throw new WorkspaceActionError(404, `Evidence claim ${id} was not found.`);
        }
        if (claim.status === "unverified") {
          throw new WorkspaceActionError(409, "Verify the references first.");
        }
        if (!claim.reasonCode) {
          throw new WorkspaceActionError(400, "Select a resolution reason code.");
        }
        state.evidenceLog = [
          {
            id: `RES-${state.evidenceLog.length + 1}`,
            claimId: claim.id,
            status: claim.status,
            reasonCode: claim.reasonCode,
            recordedAt: new Date().toISOString(),
          },
          ...state.evidenceLog,
        ];
        return state;
      });
      const claim = snapshot.state.evidenceClaims.find((entry) => entry.id === id);
      if (claim) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Recorded evidence resolution ${claim.id} (${claim.status})`,
            resource: `${claim.id} / ${claim.caseReference}`,
            policyId: "POL-BUF-001",
            approverId: actor.approverId,
            citationIds: [claim.id, claim.briefingId],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "patterns.setStatus": {
      const { id, status } = parse(patternStatusPayload, payload);
      const existing = await readDomainWorkspace("settlements", buildSettlementsSeed());
      const candidate = existing.state.patternTags.find((entry) => entry.id === id);
      if (!candidate) {
        throw new WorkspaceActionError(404, `Pattern tag ${id} was not found.`);
      }
      if (candidate.status !== "proposed") {
        throw new WorkspaceActionError(409, `Pattern tag ${id} is already ${candidate.status}.`);
      }
      const proposedMinutes = parsePatternMinutes(candidate.proposedValue);
      if (
        status === "applied" &&
        candidate.proposedChange === "Matching tolerance" &&
        proposedMinutes === null
      ) {
        throw new WorkspaceActionError(
          400,
          `Pattern tag ${id} has no valid tolerance in minutes.`,
        );
      }
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const tag = state.patternTags.find((entry) => entry.id === id);
        if (!tag) {
          throw new WorkspaceActionError(404, `Pattern tag ${id} was not found.`);
        }
        tag.status = status;
        return state;
      });
      const tag = snapshot.state.patternTags.find((entry) => entry.id === id);
      if (!tag) return snapshot;

      if (status === "rejected") {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Rejected pattern feedback ${id} (${tag.proposedChange}). No rule change.`,
            resource: `${id} / ${tag.counterparty}`,
            policyId: policyForPattern(tag.proposedChange),
            approverId: actor.approverId,
            citationIds: [id],
          });
          return risk;
        });
        return snapshot;
      }

      let ruleSummary = `applied ${tag.proposedChange}`;
      let auditPolicyId = policyForPattern(tag.proposedChange);
      await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        if (tag.proposedChange === "Matching tolerance" && proposedMinutes !== null) {
          const tier = risk.counterpartyTiers.find(
            (entry) => entry.counterparty === tag.counterparty,
          );
          if (tier) {
            tier.slaMinutes = proposedMinutes;
          } else {
            risk.counterpartyTiers.push({
              counterparty: tag.counterparty,
              tier: "Tier 3",
              slaMinutes: proposedMinutes,
              concentrationPct: 0,
              secondCheck: false,
            });
          }
          ruleSummary = `set ${tag.counterparty} tolerance to ${proposedMinutes} min in POL-TIER-004`;
        } else if (tag.proposedChange === "Alert suppression rule") {
          const policyId = `POL-PAT-${id.replace(/^PAT-/, "")}`;
          const rule = risk.policies.find((entry) => entry.policyId === policyId);
          if (rule) {
            rule.current = tag.currentValue;
            rule.threshold = tag.proposedValue;
            rule.status = "active";
          } else {
            risk.policies.push({
              policyId,
              name: `Alert suppression — ${tag.counterparty}`,
              category: "SLA Threshold",
              scope: `${tag.counterparty} / ${tag.rail}`,
              threshold: tag.proposedValue,
              current: tag.currentValue,
              limitBreachPct: 0,
              ruleTarget: `Suppress alerts per pattern ${id}`,
              modelFeature: "minutes_to_cutoff",
              status: "active",
            });
          }
          ruleSummary = `set alert suppression rule ${policyId} to "${tag.proposedValue}"`;
          auditPolicyId = policyId;
        }
        appendAuditEvent(risk, {
          actor: actor.email,
          action: `Applied pattern feedback ${id} (${tag.proposedChange}): ${ruleSummary}`,
          resource: `${id} / ${tag.counterparty}`,
          policyId: auditPolicyId,
          approverId: actor.approverId,
          citationIds: [id],
        });
        return risk;
      });

      if (tag.proposedChange === "Retraining dataset") {
        await mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (recon) => {
          let max = 0;
          for (const entry of recon.retrainingCandidates) {
            const match = /^RET-(\d+)$/.exec(entry.id);
            if (match?.[1]) max = Math.max(max, Number(match[1]));
          }
          const change = `${tag.proposedValue} for ${tag.counterparty} (${tag.rail})`;
          if (!recon.retrainingCandidates.some((entry) => entry.change === change)) {
            recon.retrainingCandidates.push({
              id: `RET-${String(max + 1).padStart(2, "0")}`,
              model: "Reference fuzzy-match scorer",
              change,
              samples: Math.max(tag.occurrences, 1),
              expectedImpact: `Pattern tag ${tag.id}: ${tag.patternType}`,
              status: "queued",
            });
          }
          return recon;
        });
      }
      return snapshot;
    }

    case "payments.setStatus": {
      const { id, status } = parse(paymentStatusPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        state.payments ??= buildSettlementsSeed().payments;
        const payment = state.payments.find((entry) => entry.id === id);
        if (!payment) {
          throw new WorkspaceActionError(404, `Payment ${id} was not found.`);
        }
        if (payment.status === status) {
          throw new WorkspaceActionError(409, `Payment ${id} is already ${status}.`);
        }
        if (payment.status === "released") {
          throw new WorkspaceActionError(409, `Payment ${id} is already released.`);
        }
        payment.status = status;
        return state;
      });
      const payment = snapshot.state.payments.find((entry) => entry.id === id);
      if (payment) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Set payment ${id} to ${status}`,
            resource: `${id} / ${payment.beneficiary}`,
            policyId: "POL-SLA-007",
            approverId: actor.approverId,
            citationIds: [id, payment.rail],
          });
          return risk;
        });
      }
      return snapshot;
    }

    case "sweeps.setStatus": {
      const { id, status } = parse(sweepStatusPayload, payload);
      const snapshot = await mutateDomainWorkspace("settlements", buildSettlementsSeed(), (state) => {
        state.sweeps ??= buildSettlementsSeed().sweeps;
        const sweep = state.sweeps.find((entry) => entry.id === id);
        if (!sweep) {
          throw new WorkspaceActionError(404, `Corridor sweep ${id} was not found.`);
        }
        if (sweep.status === status) {
          throw new WorkspaceActionError(409, `Sweep ${id} is already ${status}.`);
        }
        if (sweep.status === "executed") {
          throw new WorkspaceActionError(409, `Sweep ${id} is already executed.`);
        }
        if (status === "executed" && sweep.status !== "ready") {
          throw new WorkspaceActionError(409, `Sweep ${id} must be ready before execution.`);
        }
        sweep.status = status;
        return state;
      });
      const sweep = snapshot.state.sweeps.find((entry) => entry.id === id);
      if (sweep) {
        await mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `Set corridor sweep ${id} to ${status} (${sweep.corridor})`,
            resource: `${id} / ${sweep.sourceAccount}`,
            policyId: "POL-BUF-001",
            approverId: actor.approverId,
            citationIds: [id, sweep.corridor],
          });
          return risk;
        });
      }
      return snapshot;
    }

    default:
      throw new WorkspaceActionError(400, `Unknown settlements action: ${action}`);
  }
}

async function runRiskAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<RiskState>> {
  switch (action) {
    case "policies.approve": {
      const { policyId } = parse(policyApprovePayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const rule = risk.policies.find((entry) => entry.policyId === policyId);
        if (!rule) {
          throw new WorkspaceActionError(404, `Policy ${policyId} was not found.`);
        }
        rule.status = "active";
        const linkedWaiver = risk.escalations.find(
          (entry) =>
            entry.policyId === policyId &&
            entry.category === "Governance waiver" &&
            entry.status === "pending",
        );
        if (linkedWaiver) {
          linkedWaiver.status = "waiver_granted";
          linkedWaiver.approverId = actor.approverId;
        }
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action: linkedWaiver
            ? `Approved policy threshold change ${policyId} and settled waiver ${linkedWaiver.id}`
            : `Approved policy threshold change ${policyId}`,
          resource: policyId,
          policyId,
          approverId: actor.approverId,
          citationIds: [policyId, "Threshold review"],
        });
        return risk;
      });
    }

    case "models.setGate": {
      const { modelVersion, gateStatus } = parse(modelGatePayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const model = risk.models.find((entry) => entry.modelVersion === modelVersion);
        if (!model) {
          throw new WorkspaceActionError(404, `Model ${modelVersion} was not found.`);
        }
        model.gateStatus = gateStatus;
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action:
            gateStatus === "approved"
              ? `Approved retraining gate for ${modelVersion}`
              : gateStatus === "blocked"
                ? `Blocked retraining gate for ${modelVersion}`
                : `Returned ${modelVersion} to review`,
          resource: modelVersion,
          policyId: "POL-SLA-007",
          approverId: actor.approverId,
          citationIds: [modelVersion, "Feature drift monitor"],
        });
        return risk;
      });
    }

    case "snapshots.reconcile": {
      const { snapshotId, timeUtc, account } = parse(reconcilePayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const snapshot = risk.snapshots.find(
          (entry) =>
            entry.snapshotId === snapshotId &&
            entry.timeUtc === timeUtc &&
            entry.account === account,
        );
        if (!snapshot) {
          throw new WorkspaceActionError(
            404,
            `Snapshot ${snapshotId} (${timeUtc}) for ${account} was not found.`,
          );
        }
        snapshot.reconciled = true;
        const allReconciled = risk.snapshots.every((entry) => entry.reconciled);
        if (allReconciled) {
          risk.reportPacks = risk.reportPacks.map((pack) =>
            pack.status === "needs_reconciliation" ? { ...pack, status: "ready" } : pack,
          );
        }
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action: `Reconciled BCBS snapshot ${snapshotId} for ${account}`,
          resource: `${snapshotId} / ${account}`,
          policyId: "POL-BUF-001",
          approverId: actor.approverId,
          citationIds: [snapshotId, account],
        });
        return risk;
      });
    }

    case "packs.export": {
      const { packId } = parse(packExportPayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const pack = risk.reportPacks.find((entry) => entry.packId === packId);
        if (!pack) {
          throw new WorkspaceActionError(404, `Reporting pack ${packId} was not found.`);
        }
        if (pack.status === "needs_reconciliation") {
          throw new WorkspaceActionError(
            409,
            "Reconcile all snapshots for this period first.",
          );
        }
        if (!risk.exportedPackIds.includes(packId)) {
          risk.exportedPackIds = [...risk.exportedPackIds, packId];
          appendAuditEvent(risk, {
            actor: actor.approverId,
            action: `Exported reporting pack ${packId}`,
            resource: packId,
            policyId: "POL-BUF-001",
            approverId: actor.approverId,
            citationIds: [packId, pack.period],
          });
        }
        return risk;
      });
    }

    case "audit.verify": {
      const { eventId } = parse(auditVerifyPayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        if (!risk.auditEvents.some((event) => event.id === eventId)) {
          throw new WorkspaceActionError(404, `Audit event ${eventId} was not found.`);
        }
        if (!risk.verifiedEventIds.includes(eventId)) {
          risk.verifiedEventIds = [...risk.verifiedEventIds, eventId];
        }
        return risk;
      });
    }

    case "scenarios.validate": {
      const { id } = parse(idPayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const scenario = risk.scenarios.find((entry) => entry.id === id);
        if (!scenario) {
          throw new WorkspaceActionError(404, `Scenario ${id} was not found.`);
        }
        if (!risk.validatedScenarioIds.includes(id)) {
          risk.validatedScenarioIds = [...risk.validatedScenarioIds, id];
          appendAuditEvent(risk, {
            actor: actor.approverId,
            action: `Validated buffer target for ${id}: ${scenario.bufferReductionPass ? "pass" : "fail"}`,
            resource: id,
            policyId: "POL-BUF-001",
            approverId: actor.approverId,
            citationIds: [id, scenario.cluster],
          });
        }
        return risk;
      });
    }

    case "escalations.decide": {
      const { id, status } = parse(escalationDecidePayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const escalation = risk.escalations.find((entry) => entry.id === id);
        if (!escalation) {
          throw new WorkspaceActionError(404, `Escalation ${id} was not found.`);
        }
        escalation.status = status;
        escalation.approverId = actor.approverId;

        if (status === "approved" || status === "waiver_granted") {
          const linkedPolicy = risk.policies.find(
            (entry) =>
              entry.policyId === escalation.policyId && entry.status === "pending_approval",
          );
          if (linkedPolicy) {
            linkedPolicy.status = "active";
          }
        }

        const decisionLabel =
          status === "approved"
            ? "Approved"
            : status === "rejected"
              ? "Rejected"
              : "Granted waiver on";
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action: `${decisionLabel} escalation ${id} (${escalation.policyId})`,
          resource: `${id} / ${escalation.policyId}`,
          policyId: escalation.policyId,
          approverId: actor.approverId,
          citationIds: [id, escalation.policyId],
        });
        return risk;
      });
    }

    case "compliance.setStatus": {
      const { id, status } = parse(complianceStatusPayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const control = risk.complianceControls.find((entry) => entry.id === id);
        if (!control) {
          throw new WorkspaceActionError(404, `Compliance control ${id} was not found.`);
        }
        control.status = status;
        control.lastCheckUtc = formatUtcTime();
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action: `Marked compliance control ${id} (${control.framework}) ${status}`,
          resource: `${id} / ${control.owner}`,
          policyId: "POL-BUF-001",
          approverId: actor.approverId,
          citationIds: [id, control.framework],
        });
        return risk;
      });
    }

    case "sod.resolve": {
      const { id } = parse(idPayload, payload);
      return mutateDomainWorkspace("risk", buildRiskSeed(), (risk) => {
        const check = risk.sodChecks.find((entry) => entry.id === id);
        if (!check) {
          throw new WorkspaceActionError(404, `SoD check ${id} was not found.`);
        }
        if (check.status === "clear") {
          throw new WorkspaceActionError(409, `SoD check ${id} is already clear.`);
        }
        check.status = "clear";
        appendAuditEvent(risk, {
          actor: actor.approverId,
          action: `Cleared segregation-of-duties check ${id} for ${check.actor}`,
          resource: `${id} / ${check.actor}`,
          policyId: "POL-OVD-014",
          approverId: actor.approverId,
          citationIds: [id, check.actor],
        });
        return risk;
      });
    }

    default:
      throw new WorkspaceActionError(400, `Unknown risk action: ${action}`);
  }
}

async function runLiquidityAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<LiquidityState>> {
  switch (action) {
    case "funding.decide": {
      const { id, decision } = parse(fundingDecisionPayload, payload);
      return mutateDomainWorkspace("liquidity", buildLiquiditySeed(), (state) => {
        const option = state.funding.find((entry) => entry.id === id);
        if (!option) {
          throw new WorkspaceActionError(404, `Funding instruction ${id} was not found.`);
        }
        if (option.status !== "suggested") {
          throw new WorkspaceActionError(
            409,
            `Funding instruction ${id} is already ${option.status}.`,
          );
        }
        option.status = decision;
        const timestampUtc = formatUtcTime();
        const entryId = nextFundingAuditId(state.fundingAudit);
        const actorLabel = actor.label;
        const detail =
          decision === "approved"
            ? `${option.facility} ${formatCurrencyCompact(option.amount, option.currency)} from ${option.sourceAccount} to ${option.targetAccount}.`
            : `${option.facility} ${formatCurrencyCompact(option.amount, option.currency)} rejected by reviewer.`;
        state.fundingAudit = [
          {
            id: entryId,
            timestampUtc,
            actor: actorLabel,
            action: decision === "approved" ? "APPROVED" : "REJECTED",
            fundingId: option.id,
            detail,
            hash: hashAuditEntry(`${entryId}-${actorLabel}-${timestampUtc}-${option.id}`),
          },
          ...state.fundingAudit,
        ];
        return state;
      });
    }

    case "bcbs.breach.setStatus": {
      const { id, status } = parse(acknowledgementPayload, payload);
      return mutateDomainWorkspace("liquidity", buildLiquiditySeed(), (state) => {
        const breach = state.bcbsBreaches.find((entry) => entry.id === id);
        if (!breach) {
          throw new WorkspaceActionError(404, `BCBS breach ${id} was not found.`);
        }
        breach.status = status;
        return state;
      });
    }

    case "bcbs.resubmission.setStatus": {
      const { id, status } = parse(resubmissionStatusPayload, payload);
      return mutateDomainWorkspace("liquidity", buildLiquiditySeed(), (state) => {
        const resubmission = state.bcbsResubmissions.find((entry) => entry.id === id);
        if (!resubmission) {
          throw new WorkspaceActionError(404, `Resubmission ${id} was not found.`);
        }
        resubmission.status = status;
        return state;
      });
    }

    case "anomalies.setStatus": {
      const { id, status } = parse(acknowledgementPayload, payload);
      return mutateDomainWorkspace("liquidity", buildLiquiditySeed(), (state) => {
        const anomaly = state.anomalies.find((entry) => entry.id === id);
        if (!anomaly) {
          throw new WorkspaceActionError(404, `Anomaly ${id} was not found.`);
        }
        anomaly.status = status;
        return state;
      });
    }

    default:
      throw new WorkspaceActionError(400, `Unknown liquidity action: ${action}`);
  }
}

function nextResolutionId(resolutions: ReconciliationState["resolutions"]): string {
  let max = 300;
  for (const entry of resolutions) {
    const match = /^RES-(\d+)$/.exec(entry.id);
    if (match?.[1]) max = Math.max(max, Number(match[1]));
  }
  return `RES-${max + 1}`;
}

function nextDecisionId(decisions: ReconciliationState["decisions"]): string {
  let max = 300;
  for (const entry of decisions) {
    const match = /^DEC-(\d+)$/.exec(entry.id);
    if (match?.[1]) max = Math.max(max, Number(match[1]));
  }
  return `DEC-${max + 1}`;
}

function nextExceptionAuditId(audit: SharedState["exceptionAudit"]): string {
  let max = 100;
  for (const entry of audit) {
    const match = /^EXA-(\d+)$/.exec(entry.id);
    if (match?.[1]) max = Math.max(max, Number(match[1]));
  }
  return `EXA-${max + 1}`;
}

async function runReconciliationAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<ReconciliationState>> {
  switch (action) {
    case "breaks.setStatus": {
      const { id, status } = parse(breakStatusPayload, payload);
      return mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (state) => {
        const item = state.breakQueue.find((entry) => entry.id === id);
        if (!item) {
          throw new WorkspaceActionError(404, `Break ${id} was not found.`);
        }
        item.status = status;
        return state;
      });
    }

    case "resolutions.create": {
      const { breakId, action: resolutionAction, amount, note, candidateRef } = parse(
        resolutionCreatePayload,
        payload,
      );
      return mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (state) => {
        const queueItem = state.breakQueue.find((entry) => entry.id === breakId);
        if (!queueItem) {
          throw new WorkspaceActionError(404, `Break ${breakId} was not found.`);
        }
        const trimmedAmount = amount?.trim() ?? "";
        if (
          resolutionAction !== "match" &&
          resolutionAction !== "write-off" &&
          trimmedAmount.length === 0
        ) {
          throw new WorkspaceActionError(
            400,
            "Enter an amount for this resolution action.",
          );
        }
        if (trimmedAmount.length > 0) {
          const numericAmount = Number(trimmedAmount);
          if (!Number.isFinite(numericAmount) || numericAmount < 0) {
            throw new WorkspaceActionError(400, "Enter a valid amount for this resolution action.");
          }
        }
        const candidatePart = candidateRef?.trim()
          ? ` using candidate ${candidateRef.trim()}`
          : "";
        const amountPart =
          trimmedAmount.length > 0
            ? ` Amount: ${queueItem.currency} ${trimmedAmount}.`
            : "";
        const detail = `${RESOLUTION_LABEL[resolutionAction]} on ${breakId}${candidatePart}.${amountPart}`;
        const entry = {
          id: nextResolutionId(state.resolutions),
          breakId,
          action: resolutionAction,
          detail,
          note,
          timeUtc: formatUtcTime(),
        };
        state.resolutions = [entry, ...state.resolutions];
        if (!state.resolvedBreaks.includes(breakId)) {
          state.resolvedBreaks = [...state.resolvedBreaks, breakId];
        }
        queueItem.status = "resolved";
        return state;
      });
    }

    case "feedback.record": {
      const { breakId, modelSuggestion, analystDecision, outcome, note } = parse(
        feedbackRecordPayload,
        payload,
      );
      const snapshot = await mutateDomainWorkspace(
        "reconciliation",
        buildReconciliationSeed(),
        (state) => {
          if (!state.breakQueue.some((entry) => entry.id === breakId)) {
            throw new WorkspaceActionError(404, `Break ${breakId} was not found.`);
          }
          state.decisions = [
            {
              id: nextDecisionId(state.decisions),
              breakId,
              modelSuggestion,
              analystDecision,
              outcome,
              analyst: actor.label,
              timestampUtc: formatUtcTime(),
              note: note?.trim() || "No extra note.",
            },
            ...state.decisions,
          ];
          state.feedbackCaptured += 1;
          return state;
        },
      );
      const recorded = snapshot.state.decisions[0];
      const feedbackDecision =
        outcome === "rejected"
          ? "FALSE_POSITIVE"
          : outcome === "modified"
            ? "BREAK_OVERRIDE"
            : "MANUAL_MATCH_APPROVED";
      try {
        await publishOperatorFeedback({
          feedbackId: recorded?.id ?? `DEC-${Date.now()}`,
          caseId: breakId,
          actorId: actor.id,
          decision: feedbackDecision,
          notes: `Outcome: ${outcome}. Analyst: ${analystDecision}.${note?.trim() ? ` Note: ${note.trim()}` : ""}`,
        });
      } catch (error) {
        console.warn(
          "[feedback] saved feedback, but could not publish the Kafka event:",
          error instanceof Error ? error.message : String(error),
        );
      }
      return snapshot;
    }

    case "retraining.approve": {
      const { id } = parse(retrainingApprovePayload, payload);
      const snapshot = await mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (state) => {
        const candidate = state.retrainingCandidates.find((entry) => entry.id === id);
        if (!candidate) {
          throw new WorkspaceActionError(404, `Retraining job ${id} was not found.`);
        }
        if (candidate.status !== "queued") {
          throw new WorkspaceActionError(
            409,
            `Retraining job ${id} is already ${candidate.status}.`,
          );
        }
        candidate.status = "approved";
        return state;
      });
      void import("node:child_process").then(async ({ spawn }) => {
        const { existsSync } = await import("node:fs");
        const path = await import("node:path");
        const mlDir =
          [
            path.resolve(process.cwd(), "../../ml-workers"),
            path.resolve(process.cwd(), "ml-workers"),
          ].find((dir) => existsSync(path.join(dir, "train_anomaly.py"))) ??
          path.resolve(process.cwd(), "../../ml-workers");
        const winPy = path.join(mlDir, ".venv", "Scripts", "python.exe");
        const nixPy = path.join(mlDir, ".venv", "bin", "python");
        const pyBin = existsSync(winPy) ? winPy : existsSync(nixPy) ? nixPy : "python";
        const child = spawn(pyBin, ["train_anomaly.py"], {
          cwd: mlDir,
          detached: true,
          stdio: "ignore",
        });
        child.unref();
      }).catch(() => {});
      return snapshot;
    }

    case "copilot.saveDraft": {
      const { draftId, body } = parse(draftPayload, payload);
      return mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (state) => {
        assertDraft(state, draftId);
        state.draftEdits = { ...state.draftEdits, [draftId]: body };
        return state;
      });
    }

    case "copilot.sendDraft": {
      const { draftId, body } = parse(draftPayload, payload);
      return mutateDomainWorkspace("reconciliation", buildReconciliationSeed(), (state) => {
        assertDraft(state, draftId);
        state.draftEdits = { ...state.draftEdits, [draftId]: body };
        if (!state.sentDraftIds.includes(draftId)) {
          state.sentDraftIds = [...state.sentDraftIds, draftId];
        }
        return state;
      });
    }

    default:
      throw new WorkspaceActionError(400, `Unknown reconciliation action: ${action}`);
  }
}

async function runSharedAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<SharedState>> {
  switch (action) {
    case "exceptions.decide": {
      const { id, action: decision, note } = parse(exceptionDecidePayload, payload);
      return mutateWorkspace("shared", buildSharedSeed(), (state) => {
        const exception = state.exceptions.find((entry) => entry.id === id);
        if (!exception) {
          throw new WorkspaceActionError(404, `Exception ${id} was not found.`);
        }
        exception.status = EXCEPTION_STATUS[decision];
        const timeUtc = formatUtcTime();
        state.exceptionAudit = [
          {
            id: nextExceptionAuditId(state.exceptionAudit),
            exceptionId: id,
            action: decision,
            note: note?.trim() || "No extra note.",
            actor: actor.label,
            timeUtc,
          },
          ...state.exceptionAudit,
        ];
        return state;
      });
    }

    case "notifications.markRead": {
      const { id } = parse(idPayload, payload);
      if (!allNotificationIds().includes(id)) {
        throw new WorkspaceActionError(404, `Notification ${id} was not found.`);
      }
      return mutateWorkspace("shared", buildSharedSeed(), (state) => {
        if (!state.notificationsReadIds.includes(id)) {
          state.notificationsReadIds = [...state.notificationsReadIds, id];
        }
        return state;
      });
    }

    case "notifications.markAllRead": {
      return mutateWorkspace("shared", buildSharedSeed(), (state) => {
        state.notificationsReadIds = allNotificationIds();
        return state;
      });
    }

    case "briefings.save": {
      const data = parse(briefingSavePayload, payload);
      return mutateWorkspace("shared", buildSharedSeed(), (state) => {
        const existing = state.briefings ?? [];
        state.briefings = [
          {
            briefingId: data.briefing_id,
            query: data.query,
            briefing: data.briefing,
            citations: data.citations.map((citation) => ({
              sopId: citation.sop_id,
              title: citation.title,
              excerpt: citation.excerpt,
              similarity: citation.similarity,
              source: citation.source,
            })),
            numericVerification: {
              passed: data.numeric_verification.passed,
              verifiedNumbers: data.numeric_verification.verified_numbers,
              ungroundedNumbers: data.numeric_verification.ungrounded_numbers,
              policyAction: data.numeric_verification.policy_action,
            },
            modelName: data.model_name,
            guardrailPassed: data.guardrail_passed,
            latencyMs: data.latency_ms,
            savedAt: data.saved_at,
            savedBy: actor.label,
          },
          ...existing.filter((entry) => entry.briefingId !== data.briefing_id),
        ].slice(0, 25);
        return state;
      });
    }

    default:
      throw new WorkspaceActionError(400, `Unknown shared action: ${action}`);
  }
}

export async function runWorkspaceAction(
  workspace: WorkspaceKey,
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<unknown>> {
  if (!isWorkspaceKey(workspace)) {
    throw new WorkspaceActionError(404, "Unknown workspace");
  }
  const requiredRole = REQUIRED_WORKSPACE_ROLE[workspace];
  if (requiredRole && actor.role !== requiredRole) {
    throw new WorkspaceActionError(
      403,
      `Role '${actor.role}' cannot run ${workspace} actions. The ${requiredRole} role is required.`,
    );
  }
  if (workspace === "settlements") {
    const snapshot = await runSettlementsAction(action, payload, actor);
    return { ...snapshot, state: withSettlementDefaults(snapshot.state) };
  }
  if (workspace === "risk") {
    return runRiskAction(action, payload, actor);
  }
  if (workspace === "liquidity") {
    return runLiquidityAction(action, payload, actor);
  }
  if (workspace === "reconciliation") {
    return runReconciliationAction(action, payload, actor);
  }
  return runSharedAction(action, payload, actor);
}
