import type {
  LiquidityState,
  ReconciliationState,
  RiskState,
  SettlementsState,
  SharedState,
  WorkspaceKey,
} from "@/lib/workspace-model";

export type WorkspaceStateMap = {
  settlements: SettlementsState;
  risk: RiskState;
  liquidity: LiquidityState;
  reconciliation: ReconciliationState;
  shared: SharedState;
};

/**
 * Return an empty workspace state. Pages use this before the database
 * responds so they never show seed or sample data.
 */
export function createEmptyWorkspaceState<K extends WorkspaceKey>(
  workspace: K,
): WorkspaceStateMap[K] {
  const empty: { [P in WorkspaceKey]: WorkspaceStateMap[P] } = {
    settlements: {
      queue: [],
      releases: [],
      payments: [],
      sweeps: [],
      flaggedQueueIds: [],
      failures: [],
      dispositions: [],
      remediations: [],
      evidenceClaims: [],
      evidenceLog: [],
      patternTags: [],
    },
    risk: {
      policies: [],
      counterpartyTiers: [],
      models: [],
      featureDrift: [],
      manualOverrides: [],
      snapshots: [],
      shortfallHistory: [],
      reportPacks: [],
      exportedPackIds: [],
      auditEvents: [],
      verifiedEventIds: [],
      sodChecks: [],
      complianceControls: [],
      scenarios: [],
      validatedScenarioIds: [],
      escalations: [],
      rootCauseSteps: [],
    },
    liquidity: {
      funding: [],
      fundingAudit: [],
      bcbsBreaches: [],
      bcbsResubmissions: [],
      anomalies: [],
      bcbsMetrics: [],
      positionLadder: [],
      forecastSeries: [],
      stressScenarios: [],
    },
    reconciliation: {
      breakQueue: [],
      resolutions: [],
      resolvedBreaks: [],
      decisions: [],
      retrainingCandidates: [],
      feedbackCaptured: 0,
      sentDraftIds: [],
      draftEdits: {},
    },
    shared: {
      exceptions: [],
      exceptionAudit: [],
      notificationsReadIds: [],
      briefings: [],
    },
  };
  return empty[workspace];
}
