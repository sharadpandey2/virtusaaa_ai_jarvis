import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  getOrSeedWorkspace,
  mutateWorkspace,
  type WorkspaceSnapshot,
} from "@Cash-Liquidity/db/workspace-store";
import {
  buildRiskSeed,
  buildSettlementsSeed,
  isWorkspaceKey,
  type RiskState,
  type SettlementsState,
  type WorkspaceKey,
} from "@/lib/workspace-model";
import type { AuditReviewEvent } from "@/features/risk/governance-data";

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

const REQUIRED_WORKSPACE_ROLE: Record<WorkspaceKey, string> = {
  settlements: "settlements-specialist",
  risk: "risk-controller",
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

export async function readWorkspaceState(
  workspace: WorkspaceKey,
): Promise<WorkspaceSnapshot<unknown>> {
  if (workspace === "settlements") {
    return getOrSeedWorkspace("settlements", buildSettlementsSeed());
  }
  return getOrSeedWorkspace("risk", buildRiskSeed());
}

async function runSettlementsAction(
  action: string,
  payload: unknown,
  actor: WorkspaceActor,
): Promise<WorkspaceSnapshot<SettlementsState>> {
  switch (action) {
    case "queue.setPriority": {
      const { id, priority } = parse(queuePriorityPayload, payload);
      return mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const failure = state.failures.find((item) => item.id === id);
        if (!failure) {
          throw new WorkspaceActionError(404, `Upstream failure ${id} was not found.`);
        }
        failure.status = status;
        return state;
      });
      const failure = snapshot.state.failures.find((item) => item.id === id);
      if (failure) {
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const item = state.dispositions.find((entry) => entry.id === id);
        if (!item) {
          throw new WorkspaceActionError(404, `Disposition item ${id} was not found.`);
        }
        item.status = kind === "True Break" ? "true_break" : "benign_delay";
        item.assignedTeam = team;
        return state;
      });
      await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
      return mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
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
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      const snapshot = await mutateWorkspace("settlements", buildSettlementsSeed(), (state) => {
        const tag = state.patternTags.find((entry) => entry.id === id);
        if (!tag) {
          throw new WorkspaceActionError(404, `Pattern tag ${id} was not found.`);
        }
        tag.status = status;
        return state;
      });
      const tag = snapshot.state.patternTags.find((entry) => entry.id === id);
      if (tag && (status === "applied" || status === "rejected")) {
        await mutateWorkspace("risk", buildRiskSeed(), (risk) => {
          appendAuditEvent(risk, {
            actor: actor.email,
            action: `${status === "applied" ? "Applied" : "Rejected"} pattern feedback ${id} (${tag.proposedChange})`,
            resource: `${id} / ${tag.counterparty}`,
            policyId: policyForPattern(tag.proposedChange),
            approverId: actor.approverId,
            citationIds: [id],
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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
      return mutateWorkspace("risk", buildRiskSeed(), (risk) => {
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

    default:
      throw new WorkspaceActionError(400, `Unknown risk action: ${action}`);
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
  if (actor.role !== requiredRole) {
    throw new WorkspaceActionError(
      403,
      `Role '${actor.role}' cannot run ${workspace} actions. The ${requiredRole} role is required.`,
    );
  }
  if (workspace === "settlements") {
    return runSettlementsAction(action, payload, actor);
  }
  return runRiskAction(action, payload, actor);
}
