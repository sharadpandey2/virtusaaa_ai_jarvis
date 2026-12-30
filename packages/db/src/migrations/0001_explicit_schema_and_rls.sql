-- Explicit schema for workspace domain tables, treasury overview, access,
-- pgvector embeddings, and SOP documents. Created by migration only.
-- Runtime stores no longer run CREATE TABLE or ALTER TABLE.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS workspace_states (
    workspace text PRIMARY KEY,
    state jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS workspace_storage_modes (
    workspace text PRIMARY KEY,
    mode text NOT NULL DEFAULT 'domain',
    updated_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS workspace_states_backups (
    id text PRIMARY KEY,
    workspace text NOT NULL,
    state jsonb NOT NULL,
    legacy_updated_at timestamptz,
    backed_up_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS settlement_queue_items (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail_type text NOT NULL,
    rail text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    instruction_type text NOT NULL,
    cutoff_utc text NOT NULL,
    sla_minutes integer NOT NULL,
    status text NOT NULL,
    flagged boolean NOT NULL DEFAULT false
  );

CREATE TABLE IF NOT EXISTS settlement_releases (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    cutoff_utc text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS settlement_upstream_failures (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    category text NOT NULL,
    source text NOT NULL,
    reference text NOT NULL,
    account text NOT NULL,
    account_type text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    reported_utc text NOT NULL,
    delay_minutes integer NOT NULL,
    downstream_break text NOT NULL,
    detail text NOT NULL,
    next_step text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS settlement_dispositions (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    anomaly_type text NOT NULL,
    reference text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    model_score double precision NOT NULL,
    model_reason text NOT NULL,
    suggested_disposition text NOT NULL,
    suggested_team text NOT NULL,
    status text NOT NULL,
    assigned_team text NOT NULL
  );

CREATE TABLE IF NOT EXISTS settlement_remediations (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    action_type text NOT NULL,
    reference text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    description text NOT NULL,
    required_role text NOT NULL,
    status text NOT NULL,
    first_signer text,
    first_signer_id text,
    second_signer text,
    second_signer_id text
  );

CREATE TABLE IF NOT EXISTS settlement_evidence_claims (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    briefing_id text NOT NULL,
    briefing_title text NOT NULL,
    case_reference text NOT NULL,
    claim text NOT NULL,
    conclusion text NOT NULL,
    status text NOT NULL,
    reason_code text
  );

CREATE TABLE IF NOT EXISTS settlement_evidence_references (
    claim_id text NOT NULL REFERENCES settlement_evidence_claims(id) ON DELETE CASCADE,
    id text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    standard text NOT NULL,
    source text NOT NULL,
    excerpt text NOT NULL,
    matches_claim boolean NOT NULL,
    PRIMARY KEY (claim_id, id)
  );

CREATE TABLE IF NOT EXISTS settlement_evidence_resolutions (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    claim_id text NOT NULL,
    status text NOT NULL,
    reason_code text NOT NULL,
    recorded_at text NOT NULL
  );

CREATE TABLE IF NOT EXISTS settlement_pattern_tags (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    counterparty text NOT NULL,
    rail text NOT NULL,
    pattern_type text NOT NULL,
    observation text NOT NULL,
    average_lag_minutes integer NOT NULL,
    occurrences integer NOT NULL,
    proposed_change text NOT NULL,
    current_value text NOT NULL,
    proposed_value text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS reconciliation_breaks (
    id serial PRIMARY KEY,
    break_id text NOT NULL UNIQUE,
    match_id text,
    transaction_id text NOT NULL,
    entity_id text NOT NULL,
    account_id text,
    amount double precision,
    currency text,
    reason_code text NOT NULL,
    category text,
    status text NOT NULL DEFAULT 'OPEN',
    assigned_to text,
    priority integer NOT NULL DEFAULT 3,
    resolution_notes text,
    resolved_at timestamp,
    due_at timestamp,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  );

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS sort_order integer;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS priority_label text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS bank text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS ledger_ref text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS bank_ref text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS source text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS counterparty text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS age_minutes integer;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS cutoff_utc text;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS sla_minutes integer;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS confidence integer;

ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS summary text;

CREATE TABLE IF NOT EXISTS reconciliation_matches (
    id serial PRIMARY KEY,
    match_id text NOT NULL UNIQUE,
    transaction_id text NOT NULL,
    matched_reference text,
    status text NOT NULL,
    confidence double precision NOT NULL,
    created_at timestamp NOT NULL DEFAULT now()
  );

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS sort_order integer;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS action text;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS candidate_ref text;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS amount_text text;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS detail text;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS note text;

ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS time_utc text;

CREATE TABLE IF NOT EXISTS operator_feedback (
    id serial PRIMARY KEY,
    feedback_id text NOT NULL UNIQUE,
    case_id text NOT NULL,
    actor_id text,
    decision text NOT NULL,
    notes text,
    adjusted_threshold double precision,
    created_at timestamp NOT NULL DEFAULT now()
  );

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS sort_order integer;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS model_suggestion text;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS analyst_decision text;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS outcome text;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS analyst_label text;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS timestamp_utc text;

ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS note_text text;

CREATE TABLE IF NOT EXISTS reconciliation_retraining_candidates (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    model text NOT NULL,
    change text NOT NULL,
    samples integer NOT NULL,
    expected_impact text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS reconciliation_copilot_drafts (
    draft_id text PRIMARY KEY,
    body text NOT NULL,
    sent boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS reconciliation_state_meta (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS settlement_payments (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail text NOT NULL,
    beneficiary text NOT NULL,
    corridor text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    value_date text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS settlement_corridor_sweeps (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    corridor text NOT NULL,
    source_account text NOT NULL,
    target_account text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_policies (
    policy_id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    category text NOT NULL,
    scope text NOT NULL,
    threshold text NOT NULL,
    current_value text NOT NULL,
    limit_breach_pct double precision NOT NULL,
    rule_target text NOT NULL,
    model_feature text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_counterparty_tiers (
    counterparty text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    tier text NOT NULL,
    sla_minutes integer NOT NULL,
    concentration_pct double precision NOT NULL,
    second_check boolean NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_models (
    model_version text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    model_name text NOT NULL,
    stage text NOT NULL,
    precision double precision NOT NULL,
    recall double precision NOT NULL,
    pr_auc double precision NOT NULL,
    false_positive_rate double precision NOT NULL,
    wape_pct double precision NOT NULL,
    mae double precision NOT NULL,
    interval_coverage_pct integer NOT NULL,
    feature_drift_score double precision NOT NULL,
    override_rate_pct double precision NOT NULL,
    gate_status text NOT NULL,
    notes text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_feature_drift (
    feature text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    drift_score double precision NOT NULL,
    threshold double precision NOT NULL,
    status text NOT NULL,
    detail text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_manual_overrides (
    case_id text NOT NULL,
    override_date text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    model_version text NOT NULL,
    override_reason_code text NOT NULL,
    approver_id text NOT NULL,
    immutable_log_hash text NOT NULL,
    PRIMARY KEY (case_id, override_date)
  );

CREATE TABLE IF NOT EXISTS risk_bcbs_snapshots (
    snapshot_id text NOT NULL,
    time_utc text NOT NULL,
    account text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    ledger_balance text NOT NULL,
    statement_balance text NOT NULL,
    buffer text NOT NULL,
    overdraft text NOT NULL,
    shortfall_minutes integer NOT NULL,
    reconciled boolean NOT NULL DEFAULT false,
    PRIMARY KEY (snapshot_id, time_utc, account)
  );

CREATE TABLE IF NOT EXISTS risk_shortfall_history (
    shortfall_date text NOT NULL,
    account text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    peak_shortfall text NOT NULL,
    duration_minutes integer NOT NULL,
    cause text NOT NULL,
    overdraft_cost text NOT NULL,
    PRIMARY KEY (shortfall_date, account)
  );

CREATE TABLE IF NOT EXISTS risk_report_packs (
    pack_id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    audience text NOT NULL,
    period text NOT NULL,
    status text NOT NULL,
    format text NOT NULL,
    exported boolean NOT NULL DEFAULT false
  );

CREATE TABLE IF NOT EXISTS risk_audit_events (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    time_utc text NOT NULL,
    actor text NOT NULL,
    actor_type text NOT NULL,
    action text NOT NULL,
    resource text NOT NULL,
    policy_id text NOT NULL,
    approver_id text NOT NULL,
    immutable_log_hash text NOT NULL,
    citation_ids jsonb NOT NULL,
    funds_movement boolean NOT NULL,
    llm_initiated boolean NOT NULL,
    rbac_ok boolean NOT NULL,
    sod_ok boolean NOT NULL,
    tokenized boolean NOT NULL,
    verified boolean NOT NULL DEFAULT false
  );

CREATE TABLE IF NOT EXISTS risk_sod_checks (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    actor text NOT NULL,
    conflicting_roles text NOT NULL,
    detail text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_compliance_controls (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    framework text NOT NULL,
    requirement text NOT NULL,
    owner text NOT NULL,
    status text NOT NULL,
    last_check_utc text NOT NULL
  );

CREATE TABLE IF NOT EXISTS risk_scenarios (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    cluster text NOT NULL,
    severity text NOT NULL,
    probability_pct double precision NOT NULL,
    projected_shortfall text NOT NULL,
    buffer_after text NOT NULL,
    overdraft_cost text NOT NULL,
    buffer_reduction_tested_pct double precision NOT NULL,
    buffer_reduction_pass boolean NOT NULL,
    narrative text NOT NULL,
    validated boolean NOT NULL DEFAULT false
  );

CREATE TABLE IF NOT EXISTS risk_escalations (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    title text NOT NULL,
    routed_from text NOT NULL,
    category text NOT NULL,
    policy_id text NOT NULL,
    limit_breach_pct double precision NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    requested_by text NOT NULL,
    detail text NOT NULL,
    status text NOT NULL,
    approver_id text
  );

CREATE TABLE IF NOT EXISTS risk_root_cause_steps (
    stage text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    title text NOT NULL,
    detail text NOT NULL,
    tone text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_funding_options (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    facility text NOT NULL,
    kind text NOT NULL,
    source_account text NOT NULL,
    target_account text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    cost_bps double precision NOT NULL,
    cutoff_utc text NOT NULL,
    rationale text NOT NULL,
    requested_by text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_funding_audit (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    timestamp_utc text NOT NULL,
    actor text NOT NULL,
    action text NOT NULL,
    funding_id text NOT NULL,
    detail text NOT NULL,
    hash text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_bcbs_breaches (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    metric text NOT NULL,
    limit_text text NOT NULL,
    actual text NOT NULL,
    breach_time_utc text NOT NULL,
    severity text NOT NULL,
    owner text NOT NULL,
    status text NOT NULL,
    note text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_bcbs_resubmissions (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    payment_ref text NOT NULL,
    account text NOT NULL,
    amount text NOT NULL,
    reason text NOT NULL,
    flagged_at_utc text NOT NULL,
    resubmit_by_utc text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_anomalies (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    anomaly_type text NOT NULL,
    severity text NOT NULL,
    account text NOT NULL,
    bank text NOT NULL,
    currency text NOT NULL,
    amount double precision NOT NULL,
    detected_at_utc text NOT NULL,
    cutoff_utc text NOT NULL,
    minutes_to_cutoff integer NOT NULL,
    observed text NOT NULL,
    baseline text NOT NULL,
    deviation text NOT NULL,
    detail text NOT NULL,
    recommended_action text NOT NULL,
    status text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_bcbs_metrics (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    metric text NOT NULL,
    definition text NOT NULL,
    metric_value text NOT NULL,
    limit_text text NOT NULL,
    utilization_pct double precision,
    status text NOT NULL,
    updated_utc text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_position_ladder (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    currency text NOT NULL,
    bank text NOT NULL,
    account_number text NOT NULL,
    account_type text NOT NULL,
    opening_balance double precision NOT NULL,
    expected_balance double precision NOT NULL,
    actual_balance double precision NOT NULL,
    liquidity_buffer double precision NOT NULL,
    usd_equivalent double precision NOT NULL,
    overdraft_limit double precision NOT NULL,
    cutoff_rail text NOT NULL,
    cutoff_utc text NOT NULL,
    cutoff_minutes_remaining integer NOT NULL,
    last_updated_utc text NOT NULL
  );

CREATE TABLE IF NOT EXISTS liquidity_forecast_points (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    time_label text NOT NULL,
    expected double precision NOT NULL,
    actual double precision,
    forecast double precision,
    band_low double precision,
    band_high double precision
  );

CREATE TABLE IF NOT EXISTS liquidity_stress_scenarios (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    description text NOT NULL,
    shock_usd_m double precision NOT NULL,
    shock_from_time text NOT NULL
  );

CREATE TABLE IF NOT EXISTS organization (
    id text PRIMARY KEY,
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    logo text,
    metadata text,
    created_at timestamp NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS treasury_entities (
    id text PRIMARY KEY,
    organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
    name text NOT NULL,
    lei text,
    base_currency text NOT NULL,
    country text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS treasury_accounts (
    id text PRIMARY KEY,
    entity_id text NOT NULL REFERENCES treasury_entities(id) ON DELETE CASCADE,
    account_number text NOT NULL,
    iban text,
    account_type text NOT NULL DEFAULT 'NOSTRO',
    bank_name text,
    currency text NOT NULL,
    country text,
    opening_balance double precision NOT NULL DEFAULT 0,
    minimum_buffer double precision NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS account_balance_snapshots (
    id serial PRIMARY KEY,
    account_id text NOT NULL REFERENCES treasury_accounts(id) ON DELETE CASCADE,
    currency text NOT NULL,
    balance double precision NOT NULL,
    available_balance double precision,
    snapshot_at timestamp NOT NULL DEFAULT now(),
    created_at timestamp NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS liquidity_forecasts (
    id serial PRIMARY KEY,
    account_id text NOT NULL,
    currency text NOT NULL,
    horizon_hours integer NOT NULL,
    min_projected_balance double precision NOT NULL,
    breach_probability double precision NOT NULL,
    forecasts jsonb NOT NULL,
    created_at timestamp NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS treasury_data_feeds (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    source text NOT NULL,
    standard text NOT NULL,
    latency_seconds double precision NOT NULL,
    sla_target_seconds double precision NOT NULL,
    auto_match_rate double precision NOT NULL,
    status text NOT NULL,
    last_heartbeat_utc text NOT NULL
  );

CREATE TABLE IF NOT EXISTS embeddings (
      id text PRIMARY KEY,
      content text NOT NULL,
      embedding vector(384),
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      embedding_model text NOT NULL DEFAULT 'local-hash-v1'
    );

ALTER TABLE embeddings
     ADD COLUMN IF NOT EXISTS embedding_model text NOT NULL DEFAULT 'local-hash-v1';

CREATE INDEX IF NOT EXISTS embeddings_embedding_hnsw_idx
     ON embeddings USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS sop_documents (
      id serial PRIMARY KEY,
      sop_id text NOT NULL UNIQUE,
      title text NOT NULL,
      content text NOT NULL,
      embedding vector(384) NOT NULL,
      embedding_model text NOT NULL DEFAULT 'local-hash-v1',
      created_at timestamp NOT NULL DEFAULT now()
    );

ALTER TABLE sop_documents
     ADD COLUMN IF NOT EXISTS embedding_model text NOT NULL DEFAULT 'local-hash-v1';

CREATE INDEX IF NOT EXISTS sop_documents_embedding_hnsw_idx
     ON sop_documents USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS workspace_domain_meta (
    workspace text PRIMARY KEY,
    updated_at timestamptz NOT NULL DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS workspace_access (
  email text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  workspaces jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Demo access accounts for local sandbox sign-in.
INSERT INTO workspace_access (email, name, workspaces) VALUES
  ('demo.liquidity@example.com', 'Demo Liquidity Manager', '["liquidity"]'::jsonb),
  ('demo.recon@example.com', 'Demo Recon Analyst', '["reconciliation"]'::jsonb),
  ('demo.settle@example.com', 'Demo Treasury Ops', '["settlements"]'::jsonb),
  ('demo.risk@example.com', 'Demo Risk Controller', '["risk"]'::jsonb)
ON CONFLICT (email) DO NOTHING;

-- Row-level security -------------------------------------------------------
-- The runtime connection can have BYPASSRLS. Stores switch to app_runtime with
-- SET LOCAL ROLE inside the transaction, so these policies apply to all
-- workspace reads and writes. Missing context fails closed (no rows).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
    CREATE ROLE app_runtime NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO app_runtime;
GRANT app_runtime TO CURRENT_USER;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_runtime;


ALTER TABLE public.settlement_queue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_queue_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_queue_items;
CREATE POLICY workspace_isolation ON public.settlement_queue_items
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_releases FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_releases;
CREATE POLICY workspace_isolation ON public.settlement_releases
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_payments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_payments;
CREATE POLICY workspace_isolation ON public.settlement_payments
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_corridor_sweeps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_corridor_sweeps FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_corridor_sweeps;
CREATE POLICY workspace_isolation ON public.settlement_corridor_sweeps
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_upstream_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_upstream_failures FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_upstream_failures;
CREATE POLICY workspace_isolation ON public.settlement_upstream_failures
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_dispositions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_dispositions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_dispositions;
CREATE POLICY workspace_isolation ON public.settlement_dispositions
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_remediations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_remediations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_remediations;
CREATE POLICY workspace_isolation ON public.settlement_remediations
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_evidence_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_evidence_claims FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_evidence_claims;
CREATE POLICY workspace_isolation ON public.settlement_evidence_claims
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_evidence_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_evidence_references FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_evidence_references;
CREATE POLICY workspace_isolation ON public.settlement_evidence_references
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_evidence_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_evidence_resolutions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_evidence_resolutions;
CREATE POLICY workspace_isolation ON public.settlement_evidence_resolutions
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.settlement_pattern_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_pattern_tags FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.settlement_pattern_tags;
CREATE POLICY workspace_isolation ON public.settlement_pattern_tags
  USING (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'settlements'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.reconciliation_breaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_breaks FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.reconciliation_breaks;
CREATE POLICY workspace_isolation ON public.reconciliation_breaks
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.reconciliation_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_matches FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.reconciliation_matches;
CREATE POLICY workspace_isolation ON public.reconciliation_matches
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.operator_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operator_feedback FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.operator_feedback;
CREATE POLICY workspace_isolation ON public.operator_feedback
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.reconciliation_retraining_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_retraining_candidates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.reconciliation_retraining_candidates;
CREATE POLICY workspace_isolation ON public.reconciliation_retraining_candidates
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.reconciliation_copilot_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_copilot_drafts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.reconciliation_copilot_drafts;
CREATE POLICY workspace_isolation ON public.reconciliation_copilot_drafts
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.reconciliation_state_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_state_meta FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.reconciliation_state_meta;
CREATE POLICY workspace_isolation ON public.reconciliation_state_meta
  USING (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'reconciliation'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_policies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_policies;
CREATE POLICY workspace_isolation ON public.risk_policies
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_counterparty_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_counterparty_tiers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_counterparty_tiers;
CREATE POLICY workspace_isolation ON public.risk_counterparty_tiers
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_models FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_models;
CREATE POLICY workspace_isolation ON public.risk_models
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_feature_drift ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_feature_drift FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_feature_drift;
CREATE POLICY workspace_isolation ON public.risk_feature_drift
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_manual_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_manual_overrides FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_manual_overrides;
CREATE POLICY workspace_isolation ON public.risk_manual_overrides
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_bcbs_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_bcbs_snapshots FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_bcbs_snapshots;
CREATE POLICY workspace_isolation ON public.risk_bcbs_snapshots
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_shortfall_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_shortfall_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_shortfall_history;
CREATE POLICY workspace_isolation ON public.risk_shortfall_history
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_report_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_report_packs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_report_packs;
CREATE POLICY workspace_isolation ON public.risk_report_packs
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_audit_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_audit_events;
CREATE POLICY workspace_isolation ON public.risk_audit_events
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_sod_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_sod_checks FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_sod_checks;
CREATE POLICY workspace_isolation ON public.risk_sod_checks
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_compliance_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_compliance_controls FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_compliance_controls;
CREATE POLICY workspace_isolation ON public.risk_compliance_controls
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_scenarios FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_scenarios;
CREATE POLICY workspace_isolation ON public.risk_scenarios
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_escalations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_escalations;
CREATE POLICY workspace_isolation ON public.risk_escalations
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.risk_root_cause_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_root_cause_steps FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.risk_root_cause_steps;
CREATE POLICY workspace_isolation ON public.risk_root_cause_steps
  USING (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'risk'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_funding_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_funding_options FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_funding_options;
CREATE POLICY workspace_isolation ON public.liquidity_funding_options
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_funding_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_funding_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_funding_audit;
CREATE POLICY workspace_isolation ON public.liquidity_funding_audit
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_bcbs_breaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_bcbs_breaches FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_bcbs_breaches;
CREATE POLICY workspace_isolation ON public.liquidity_bcbs_breaches
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_bcbs_resubmissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_bcbs_resubmissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_bcbs_resubmissions;
CREATE POLICY workspace_isolation ON public.liquidity_bcbs_resubmissions
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_anomalies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_anomalies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_anomalies;
CREATE POLICY workspace_isolation ON public.liquidity_anomalies
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_bcbs_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_bcbs_metrics FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_bcbs_metrics;
CREATE POLICY workspace_isolation ON public.liquidity_bcbs_metrics
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_position_ladder ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_position_ladder FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_position_ladder;
CREATE POLICY workspace_isolation ON public.liquidity_position_ladder
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_forecast_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_forecast_points FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_forecast_points;
CREATE POLICY workspace_isolation ON public.liquidity_forecast_points
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_stress_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_stress_scenarios FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_stress_scenarios;
CREATE POLICY workspace_isolation ON public.liquidity_stress_scenarios
  USING (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'liquidity'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.organization ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.organization;
CREATE POLICY workspace_isolation ON public.organization
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.treasury_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treasury_entities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.treasury_entities;
CREATE POLICY workspace_isolation ON public.treasury_entities
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.treasury_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treasury_accounts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.treasury_accounts;
CREATE POLICY workspace_isolation ON public.treasury_accounts
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.account_balance_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_balance_snapshots FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.account_balance_snapshots;
CREATE POLICY workspace_isolation ON public.account_balance_snapshots
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.liquidity_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liquidity_forecasts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.liquidity_forecasts;
CREATE POLICY workspace_isolation ON public.liquidity_forecasts
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.treasury_data_feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treasury_data_feeds FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.treasury_data_feeds;
CREATE POLICY workspace_isolation ON public.treasury_data_feeds
  USING (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    current_setting('app.workspace', true) = 'overview'
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.workspace_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_states FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.workspace_states;
CREATE POLICY workspace_isolation ON public.workspace_states
  USING (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.workspace_storage_modes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_storage_modes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.workspace_storage_modes;
CREATE POLICY workspace_isolation ON public.workspace_storage_modes
  USING (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.workspace_states_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_states_backups FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.workspace_states_backups;
CREATE POLICY workspace_isolation ON public.workspace_states_backups
  USING (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.workspace_domain_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_domain_meta FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_isolation ON public.workspace_domain_meta;
CREATE POLICY workspace_isolation ON public.workspace_domain_meta
  USING (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    workspace = current_setting('app.workspace', true)
    OR current_setting('app.rls_bypass', true) = 'on'
  );

ALTER TABLE public.workspace_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_access FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workspace_access_isolation ON public.workspace_access;
CREATE POLICY workspace_access_isolation ON public.workspace_access
  USING (
    email = current_setting('app.actor_email', true)
    OR current_setting('app.actor_admin', true) = 'on'
    OR current_setting('app.rls_bypass', true) = 'on'
  )
  WITH CHECK (
    email = current_setting('app.actor_email', true)
    OR current_setting('app.actor_admin', true) = 'on'
    OR current_setting('app.rls_bypass', true) = 'on'
  );
