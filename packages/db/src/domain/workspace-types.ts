// Domain workspace state types shared by the domain store modules.

export type DomainWorkspace = "settlements" | "reconciliation" | "risk" | "liquidity";

export interface DomainWorkspaceSnapshot<T> {
  state: T;
  updatedAt: string;
}

export interface QueueItem {
  id: string;
  railType: string;
  rail: string;
  counterparty: string;
  amount: number;
  currency: string;
  instructionType: string;
  cutoffUtc: string;
  slaMinutes: number;
  status: string;
}

export interface ReleaseItem {
  id: string;
  rail: string;
  counterparty: string;
  amount: number;
  currency: string;
  cutoffUtc: string;
  status: string;
}

export interface PaymentInstruction {
  id: string;
  rail: string;
  beneficiary: string;
  corridor: string;
  amount: number;
  currency: string;
  valueDate: string;
  status: string;
}

export interface CorridorSweep {
  id: string;
  corridor: string;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: string;
  status: string;
}

export interface UpstreamFailure {
  id: string;
  category: string;
  source: string;
  reference: string;
  account: string;
  accountType: string;
  amount: number;
  currency: string;
  reportedUtc: string;
  delayMinutes: number;
  downstreamBreak: string;
  detail: string;
  nextStep: string;
  status: string;
}

export interface DispositionItem {
  id: string;
  anomalyType: string;
  reference: string;
  counterparty: string;
  amount: number;
  currency: string;
  modelScore: number;
  modelReason: string;
  suggestedDisposition: string;
  suggestedTeam: string;
  status: string;
  assignedTeam: string;
}

export interface RemediationAction {
  id: string;
  actionType: string;
  reference: string;
  counterparty: string;
  amount: number;
  currency: string;
  description: string;
  requiredRole: string;
  status: string;
  firstSigner: string | null;
  firstSignerId?: string | null;
  secondSigner: string | null;
  secondSignerId?: string | null;
}

export interface EvidenceReference {
  id: string;
  standard: string;
  source: string;
  excerpt: string;
  matchesClaim: boolean;
}

export interface EvidenceClaim {
  id: string;
  briefingId: string;
  briefingTitle: string;
  caseReference: string;
  claim: string;
  conclusion: string;
  references: EvidenceReference[];
  status: string;
  reasonCode: string | null;
}

export interface EvidenceResolution {
  id: string;
  claimId: string;
  status: string;
  reasonCode: string;
  recordedAt: string;
}

export interface PatternTag {
  id: string;
  counterparty: string;
  rail: string;
  patternType: string;
  observation: string;
  averageLagMinutes: number;
  occurrences: number;
  proposedChange: string;
  currentValue: string;
  proposedValue: string;
  status: string;
}

export interface SettlementsStateData {
  queue: QueueItem[];
  releases: ReleaseItem[];
  payments: PaymentInstruction[];
  sweeps: CorridorSweep[];
  flaggedQueueIds: string[];
  failures: UpstreamFailure[];
  dispositions: DispositionItem[];
  remediations: RemediationAction[];
  evidenceClaims: EvidenceClaim[];
  evidenceLog: EvidenceResolution[];
  patternTags: PatternTag[];
}

export interface BreakQueueItem {
  id: string;
  priority: string;
  category: string;
  account: string;
  bank: string;
  currency: string;
  amount: number;
  ledgerRef: string;
  bankRef: string;
  source: string;
  counterparty: string;
  ageMinutes: number;
  cutoffUtc: string;
  slaMinutes: number;
  confidence: number;
  summary: string;
  status: string;
}

export interface ResolutionEntry {
  id: string;
  breakId: string;
  action: string;
  detail: string;
  note: string;
  timeUtc: string;
}

export interface AnalystDecision {
  id: string;
  breakId: string;
  modelSuggestion: string;
  analystDecision: string;
  outcome: string;
  analyst: string;
  timestampUtc: string;
  note: string;
}

export interface RetrainingCandidate {
  id: string;
  model: string;
  change: string;
  samples: number;
  expectedImpact: string;
  status: string;
}

export interface PolicyRule {
  policyId: string;
  name: string;
  category: string;
  scope: string;
  threshold: string;
  current: string;
  limitBreachPct: number;
  ruleTarget: string;
  modelFeature: string;
  status: string;
}

export interface CounterpartyTier {
  counterparty: string;
  tier: string;
  slaMinutes: number;
  concentrationPct: number;
  secondCheck: boolean;
}

export interface ModelEvaluation {
  modelVersion: string;
  modelName: string;
  stage: string;
  precision: number;
  recall: number;
  prAuc: number;
  falsePositiveRate: number;
  wapePct: number;
  mae: number;
  intervalCoveragePct: number;
  featureDriftScore: number;
  overrideRatePct: number;
  gateStatus: string;
  notes: string;
}

export interface FeatureDriftRow {
  feature: string;
  driftScore: number;
  threshold: number;
  status: string;
  detail: string;
}

export interface ManualOverride {
  caseId: string;
  modelVersion: string;
  overrideReasonCode: string;
  approverId: string;
  immutableLogHash: string;
  date: string;
}

export interface BcbsSnapshot {
  snapshotId: string;
  timeUtc: string;
  account: string;
  ledgerBalance: string;
  statementBalance: string;
  buffer: string;
  overdraft: string;
  shortfallMinutes: number;
  reconciled: boolean;
}

export interface ShortfallRow {
  date: string;
  account: string;
  peakShortfall: string;
  durationMinutes: number;
  cause: string;
  overdraftCost: string;
}

export interface ReportPack {
  packId: string;
  name: string;
  audience: string;
  period: string;
  status: string;
  format: string;
}

export interface AuditReviewEvent {
  id: string;
  timeUtc: string;
  actor: string;
  actorType: string;
  action: string;
  resource: string;
  policyId: string;
  approverId: string;
  immutableLogHash: string;
  citationIds: string[];
  fundsMovement: boolean;
  llmInitiated: boolean;
  rbacOk: boolean;
  sodOk: boolean;
  tokenized: boolean;
}

export interface SodCheck {
  id: string;
  actor: string;
  conflictingRoles: string;
  detail: string;
  status: string;
}

export interface ComplianceControl {
  id: string;
  framework: string;
  requirement: string;
  owner: string;
  status: string;
  lastCheckUtc: string;
}

export interface Scenario {
  id: string;
  name: string;
  cluster: string;
  severity: string;
  probabilityPct: number;
  projectedShortfall: string;
  bufferAfter: string;
  overdraftCost: string;
  bufferReductionTestedPct: number;
  bufferReductionPass: boolean;
  narrative: string;
}

export interface EscalationCase {
  id: string;
  title: string;
  routedFrom: string;
  category: string;
  policyId: string;
  limitBreachPct: number;
  amount: number;
  currency: string;
  requestedBy: string;
  detail: string;
  status: string;
  approverId: string | null;
}

export interface RootCauseStep {
  stage: string;
  title: string;
  detail: string;
  tone: string;
}

export interface RiskStateData {
  policies: PolicyRule[];
  counterpartyTiers: CounterpartyTier[];
  models: ModelEvaluation[];
  featureDrift: FeatureDriftRow[];
  manualOverrides: ManualOverride[];
  snapshots: BcbsSnapshot[];
  shortfallHistory: ShortfallRow[];
  reportPacks: ReportPack[];
  exportedPackIds: string[];
  auditEvents: AuditReviewEvent[];
  verifiedEventIds: string[];
  sodChecks: SodCheck[];
  complianceControls: ComplianceControl[];
  scenarios: Scenario[];
  validatedScenarioIds: string[];
  escalations: EscalationCase[];
  rootCauseSteps: RootCauseStep[];
}

export interface ReconciliationStateData {
  breakQueue: BreakQueueItem[];
  resolutions: ResolutionEntry[];
  resolvedBreaks: string[];
  decisions: AnalystDecision[];
  retrainingCandidates: RetrainingCandidate[];
  feedbackCaptured: number;
  sentDraftIds: string[];
  draftEdits: Record<string, string>;
}

export interface FundingOptionData {
  id: string;
  facility: string;
  kind: string;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: string;
  costBps: number;
  cutoffUtc: string;
  rationale: string;
  requestedBy: string;
  status: string;
}

export interface FundingAuditEntryData {
  id: string;
  timestampUtc: string;
  actor: string;
  action: string;
  fundingId: string;
  detail: string;
  hash: string;
}

export interface BcbsBreachData {
  id: string;
  metric: string;
  limit: string;
  actual: string;
  breachTimeUtc: string;
  severity: string;
  owner: string;
  status: string;
  note: string;
}

export interface BcbsResubmissionData {
  id: string;
  paymentRef: string;
  account: string;
  amount: string;
  reason: string;
  flaggedAtUtc: string;
  resubmitByUtc: string;
  status: string;
}

export interface LiquidityAnomalyData {
  id: string;
  type: string;
  severity: string;
  account: string;
  bank: string;
  currency: string;
  amount: number;
  detectedAtUtc: string;
  cutoffUtc: string;
  minutesToCutoff: number;
  observed: string;
  baseline: string;
  deviation: string;
  detail: string;
  recommendedAction: string;
  status: string;
}

export interface BcbsMetricData {
  id: string;
  metric: string;
  definition: string;
  value: string;
  limit: string;
  utilizationPct: number | null;
  status: string;
  updatedUtc: string;
}

export interface PositionLadderRowData {
  id: string;
  currency: string;
  bank: string;
  accountNumber: string;
  accountType: string;
  openingBalance: number;
  expectedBalance: number;
  actualBalance: number;
  liquidityBuffer: number;
  usdEquivalent: number;
  overdraftLimit: number;
  cutoffRail: string;
  cutoffUtc: string;
  cutoffMinutesRemaining: number;
  lastUpdatedUtc: string;
}

export interface ForecastSeriesPointData {
  time: string;
  expected: number;
  actual: number | null;
  forecast: number | null;
  bandLow: number | null;
  bandHigh: number | null;
}

export interface StressScenarioData {
  id: string;
  name: string;
  description: string;
  shockUsdM: number;
  shockFromTime: string;
}

export interface LiquidityStateData {
  funding: FundingOptionData[];
  fundingAudit: FundingAuditEntryData[];
  bcbsBreaches: BcbsBreachData[];
  bcbsResubmissions: BcbsResubmissionData[];
  anomalies: LiquidityAnomalyData[];
  bcbsMetrics: BcbsMetricData[];
  positionLadder: PositionLadderRowData[];
  forecastSeries: ForecastSeriesPointData[];
  stressScenarios: StressScenarioData[];
}
