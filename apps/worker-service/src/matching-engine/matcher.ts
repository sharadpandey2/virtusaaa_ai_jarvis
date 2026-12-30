export type MatchStatus = 'MATCHED' | 'PARTIAL' | 'UNMATCHED';

export interface MatchTransaction {
  transactionId: string;
  entityId: string;
  accountId: string;
  amount: number;
  currency: string;
  direction: 'CREDIT' | 'DEBIT';
  valueDate: string;
  counterparty?: string | null;
}

export interface LedgerReference {
  referenceId: string;
  entityId: string;
  accountId: string | null;
  amount: number;
  currency: string;
  direction: 'CREDIT' | 'DEBIT';
  valueDate: string;
  counterparty: string | null;
  reference: string | null;
}

export interface MatchRule {
  ruleId: string;
  name: string;
  matchType: string;
  priority: number;
  amountTolerance: number;
  dateToleranceDays: number;
  minimumConfidence: number;
}

export interface CandidateMatch {
  referenceId: string;
  ruleId: string;
  confidence: number;
  status: 'MATCHED' | 'PARTIAL';
}

export const DEFAULT_MATCH_RULES: MatchRule[] = [
  {
    ruleId: 'DEFAULT-EXACT',
    name: 'Exact ledger match',
    matchType: 'EXACT',
    priority: 10,
    amountTolerance: 0,
    dateToleranceDays: 0,
    minimumConfidence: 0.95,
  },
  {
    ruleId: 'DEFAULT-AMOUNT-DATE',
    name: 'Amount and date tolerance match',
    matchType: 'AMOUNT_DATE',
    priority: 20,
    amountTolerance: 50,
    dateToleranceDays: 1,
    minimumConfidence: 0.75,
  },
];

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const parsed = Date.parse(value);
    if (Number.isNaN(parsed)) return null;
    return Math.floor(parsed / 86_400_000);
  }
  const date = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Math.floor(date / 86_400_000);
}

function dateDiffDays(a: string, b: string): number {
  const left = dayNumber(a);
  const right = dayNumber(b);
  if (left === null || right === null) return Number.POSITIVE_INFINITY;
  return Math.abs(left - right);
}

function scoreReference(
  tx: MatchTransaction,
  reference: LedgerReference,
  rule: MatchRule,
): CandidateMatch | null {
  if (reference.currency !== tx.currency || reference.direction !== tx.direction) {
    return null;
  }
  if (reference.accountId && reference.accountId !== tx.accountId) {
    return null;
  }
  if (reference.amount > 0 || tx.amount > 0) {
    if (Math.abs(reference.amount - tx.amount) > rule.amountTolerance + 1e-9) {
      return null;
    }
  }
  if (dateDiffDays(reference.valueDate, tx.valueDate) > rule.dateToleranceDays) {
    return null;
  }

  const txCounterparty = normalizeText(tx.counterparty);
  const refCounterparty = normalizeText(reference.counterparty);
  const counterpartyScore =
    txCounterparty.length > 0 &&
    refCounterparty.length > 0 &&
    txCounterparty === refCounterparty
      ? 1
      : 0;

  const referenceText = normalizeText(reference.reference);
  const explicitReference =
    referenceText.length > 0 &&
    (referenceText === normalizeText(tx.transactionId) ||
      referenceText.includes(normalizeText(tx.transactionId)));

  let confidence = 0.5 + 0.25 + 0.25 * counterpartyScore;
  if (explicitReference) confidence = 1;

  const status: 'MATCHED' | 'PARTIAL' =
    confidence >= rule.minimumConfidence ? 'MATCHED' : 'PARTIAL';
  return {
    referenceId: reference.referenceId,
    ruleId: rule.ruleId,
    confidence: Number(confidence.toFixed(2)),
    status,
  };
}

/**
 * Find the best ledger reference for a transaction. References must match the
 * entity, currency, direction, account (when the reference names one), amount
 * within the rule tolerance, and value date within the rule tolerance.
 */
export function findBestMatch(
  tx: MatchTransaction,
  references: LedgerReference[],
  rules: MatchRule[] = DEFAULT_MATCH_RULES,
): CandidateMatch | null {
  const orderedRules = [...rules].sort(
    (a, b) => a.priority - b.priority || a.ruleId.localeCompare(b.ruleId),
  );
  let best: CandidateMatch | null = null;

  for (const reference of references) {
    for (const rule of orderedRules) {
      const candidate = scoreReference(tx, reference, rule);
      if (!candidate) continue;
      if (
        !best ||
        candidate.confidence > best.confidence ||
        (candidate.confidence === best.confidence && candidate.status === 'MATCHED' && best.status === 'PARTIAL')
      ) {
        best = candidate;
      }
    }
  }

  return best;
}
