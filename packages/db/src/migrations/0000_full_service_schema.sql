CREATE TABLE "alert_sla_policies" (
	"id" serial PRIMARY KEY NOT NULL,
	"policy_id" text NOT NULL,
	"category" text NOT NULL,
	"severity" text NOT NULL,
	"acknowledge_minutes" integer NOT NULL,
	"resolve_minutes" integer NOT NULL,
	"escalation_team" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "alert_sla_policies_policy_id_unique" UNIQUE("policy_id")
);
--> statement-breakpoint
CREATE TABLE "case_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"event_type" text NOT NULL,
	"actor_id" text,
	"from_status" text,
	"to_status" text,
	"note" text,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"inviter_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo" text,
	"metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "organization_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"active_organization_id" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_checkpoints" (
	"id" serial PRIMARY KEY NOT NULL,
	"checkpoint_id" text NOT NULL,
	"last_event_id" text NOT NULL,
	"last_hash" text NOT NULL,
	"event_count" integer NOT NULL,
	"verified" integer DEFAULT 0 NOT NULL,
	"verified_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audit_checkpoints_checkpoint_id_unique" UNIQUE("checkpoint_id")
);
--> statement-breakpoint
CREATE TABLE "compliance_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"report_id" text NOT NULL,
	"report_type" text NOT NULL,
	"period_start" timestamp,
	"period_end" timestamp,
	"generated_by" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"summary" jsonb,
	"output_uri" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "compliance_reports_report_id_unique" UNIQUE("report_id")
);
--> statement-breakpoint
CREATE TABLE "briefing_citations" (
	"id" serial PRIMARY KEY NOT NULL,
	"briefing_id" text NOT NULL,
	"sop_id" text NOT NULL,
	"relevance_score" double precision,
	"snippet" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "copilot_briefings" (
	"id" serial PRIMARY KEY NOT NULL,
	"briefing_id" text NOT NULL,
	"requested_by" text,
	"case_id" text,
	"entity_id" text,
	"query" text NOT NULL,
	"context_metrics" jsonb,
	"response" text,
	"model_name" text,
	"guardrail_passed" boolean DEFAULT false NOT NULL,
	"guardrail_notes" jsonb,
	"latency_ms" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "copilot_briefings_briefing_id_unique" UNIQUE("briefing_id")
);
--> statement-breakpoint
CREATE TABLE "model_thresholds" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" double precision NOT NULL,
	"description" text,
	"updated_by" text,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "model_thresholds_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "operator_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"feedback_id" text NOT NULL,
	"case_id" text NOT NULL,
	"actor_id" text,
	"decision" text NOT NULL,
	"notes" text,
	"adjusted_threshold" double precision,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "operator_feedback_feedback_id_unique" UNIQUE("feedback_id")
);
--> statement-breakpoint
CREATE TABLE "retraining_signals" (
	"id" serial PRIMARY KEY NOT NULL,
	"feedback_id" text NOT NULL,
	"case_id" text NOT NULL,
	"decision" text NOT NULL,
	"recommended_anomaly_threshold" double precision NOT NULL,
	"applied" boolean DEFAULT false NOT NULL,
	"recorded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entity_relationships" (
	"id" serial PRIMARY KEY NOT NULL,
	"from_entity_id" text NOT NULL,
	"to_entity_id" text NOT NULL,
	"relationship_type" text NOT NULL,
	"weight" double precision DEFAULT 1 NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "graph_correlation_alerts" (
	"id" serial PRIMARY KEY NOT NULL,
	"alert_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"transaction_id" text NOT NULL,
	"pattern" text NOT NULL,
	"severity" text NOT NULL,
	"correlated_transaction_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"details" jsonb,
	"status" text DEFAULT 'NEW' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "graph_correlation_alerts_alert_id_unique" UNIQUE("alert_id")
);
--> statement-breakpoint
CREATE TABLE "task" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alert_cases" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"severity" text NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"summary" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "alert_cases_case_id_unique" UNIQUE("case_id")
);
--> statement-breakpoint
CREATE TABLE "anomaly_assessments" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"is_anomaly" boolean NOT NULL,
	"anomaly_score" double precision NOT NULL,
	"normalized_risk" double precision NOT NULL,
	"reason_codes" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"actor_id" text NOT NULL,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text NOT NULL,
	"payload_hash" text NOT NULL,
	"previous_hash" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audit_events_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "cash_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"account_id" text NOT NULL,
	"amount" double precision NOT NULL,
	"currency" text NOT NULL,
	"direction" text NOT NULL,
	"value_date" text NOT NULL,
	"counterparty" text,
	"source_format" text NOT NULL,
	"encrypted_payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cash_transactions_transaction_id_unique" UNIQUE("transaction_id")
);
--> statement-breakpoint
CREATE TABLE "liquidity_forecasts" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"currency" text NOT NULL,
	"horizon_hours" integer NOT NULL,
	"min_projected_balance" double precision NOT NULL,
	"breach_probability" double precision NOT NULL,
	"forecasts" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reconciliation_matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" text NOT NULL,
	"transaction_id" text NOT NULL,
	"matched_reference" text,
	"status" text NOT NULL,
	"confidence" double precision NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reconciliation_matches_match_id_unique" UNIQUE("match_id")
);
--> statement-breakpoint
CREATE TABLE "sop_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"sop_id" text NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(384) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sop_documents_sop_id_unique" UNIQUE("sop_id")
);
--> statement-breakpoint
CREATE TABLE "account_balance_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"currency" text NOT NULL,
	"balance" double precision NOT NULL,
	"available_balance" double precision,
	"snapshot_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treasury_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"entity_id" text NOT NULL,
	"account_number" text NOT NULL,
	"iban" text,
	"account_type" text DEFAULT 'NOSTRO' NOT NULL,
	"bank_name" text,
	"currency" text NOT NULL,
	"country" text,
	"opening_balance" double precision DEFAULT 0 NOT NULL,
	"minimum_buffer" double precision DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treasury_entities" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"lei" text,
	"base_currency" text NOT NULL,
	"country" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingestion_batches" (
	"id" serial PRIMARY KEY NOT NULL,
	"batch_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"format" text NOT NULL,
	"source_channel" text DEFAULT 'api-gateway' NOT NULL,
	"correlation_id" text,
	"encrypted_payload" text,
	"checksum" text,
	"status" text DEFAULT 'RECEIVED' NOT NULL,
	"transaction_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"received_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp,
	CONSTRAINT "ingestion_batches_batch_id_unique" UNIQUE("batch_id")
);
--> statement-breakpoint
CREATE TABLE "ingestion_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"batch_id" text,
	"transaction_id" text,
	"entity_id" text,
	"correlation_id" text,
	"topic" text NOT NULL,
	"normalized_payload" jsonb,
	"amount" double precision,
	"currency" text,
	"direction" text,
	"status" text DEFAULT 'EMITTED' NOT NULL,
	"error_message" text,
	"occurred_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ingestion_events_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "match_rules" (
	"id" serial PRIMARY KEY NOT NULL,
	"rule_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"match_type" text NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"amount_tolerance" double precision DEFAULT 0 NOT NULL,
	"date_tolerance_days" integer DEFAULT 0 NOT NULL,
	"minimum_confidence" double precision DEFAULT 0.85 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "match_rules_rule_id_unique" UNIQUE("rule_id")
);
--> statement-breakpoint
CREATE TABLE "reconciliation_breaks" (
	"id" serial PRIMARY KEY NOT NULL,
	"break_id" text NOT NULL,
	"match_id" text,
	"transaction_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"account_id" text,
	"amount" double precision,
	"currency" text,
	"reason_code" text NOT NULL,
	"category" text,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"assigned_to" text,
	"priority" integer DEFAULT 3 NOT NULL,
	"resolution_notes" text,
	"resolved_at" timestamp,
	"due_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reconciliation_breaks_break_id_unique" UNIQUE("break_id")
);
--> statement-breakpoint
CREATE TABLE "reference_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"reference_id" text NOT NULL,
	"entity_id" text NOT NULL,
	"account_id" text,
	"amount" double precision NOT NULL,
	"currency" text NOT NULL,
	"direction" text NOT NULL,
	"value_date" text NOT NULL,
	"counterparty" text,
	"reference" text,
	"source_format" text,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reference_entries_reference_id_unique" UNIQUE("reference_id")
);
--> statement-breakpoint
CREATE TABLE "forecast_confidence" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"currency" text NOT NULL,
	"horizon_hours" integer NOT NULL,
	"p10" double precision NOT NULL,
	"p50" double precision NOT NULL,
	"p90" double precision NOT NULL,
	"model_version" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ml_guardrail_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"check_id" text NOT NULL,
	"run_id" text,
	"briefing_id" text,
	"rule_name" text NOT NULL,
	"passed" boolean NOT NULL,
	"severity" text DEFAULT 'LOW' NOT NULL,
	"details" jsonb,
	"checked_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ml_guardrail_checks_check_id_unique" UNIQUE("check_id")
);
--> statement-breakpoint
CREATE TABLE "ml_models" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"kind" text NOT NULL,
	"framework" text,
	"artifact_uri" text,
	"metrics" jsonb,
	"is_active" boolean DEFAULT false NOT NULL,
	"trained_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ml_scoring_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"model_id" integer,
	"service" text DEFAULT 'ml-orchestrator-service' NOT NULL,
	"kind" text NOT NULL,
	"entity_id" text,
	"transaction_id" text,
	"account_id" text,
	"input_hash" text,
	"output" jsonb,
	"fallback_used" boolean DEFAULT false NOT NULL,
	"latency_ms" integer,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ml_scoring_runs_run_id_unique" UNIQUE("run_id")
);
--> statement-breakpoint
CREATE TABLE "realtime_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"notification_id" text NOT NULL,
	"channel" text NOT NULL,
	"topic" text,
	"recipient_user_id" text,
	"entity_id" text,
	"payload" jsonb,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"error_message" text,
	"delivered_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "realtime_notifications_notification_id_unique" UNIQUE("notification_id")
);
--> statement-breakpoint
ALTER TABLE "case_events" ADD CONSTRAINT "case_events_case_id_alert_cases_case_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."alert_cases"("case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_events" ADD CONSTRAINT "case_events_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_id_user_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_checkpoints" ADD CONSTRAINT "audit_checkpoints_verified_by_user_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compliance_reports" ADD CONSTRAINT "compliance_reports_generated_by_user_id_fk" FOREIGN KEY ("generated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "briefing_citations" ADD CONSTRAINT "briefing_citations_briefing_id_copilot_briefings_briefing_id_fk" FOREIGN KEY ("briefing_id") REFERENCES "public"."copilot_briefings"("briefing_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "briefing_citations" ADD CONSTRAINT "briefing_citations_sop_id_sop_documents_sop_id_fk" FOREIGN KEY ("sop_id") REFERENCES "public"."sop_documents"("sop_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "copilot_briefings" ADD CONSTRAINT "copilot_briefings_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "model_thresholds" ADD CONSTRAINT "model_thresholds_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operator_feedback" ADD CONSTRAINT "operator_feedback_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retraining_signals" ADD CONSTRAINT "retraining_signals_feedback_id_operator_feedback_feedback_id_fk" FOREIGN KEY ("feedback_id") REFERENCES "public"."operator_feedback"("feedback_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_balance_snapshots" ADD CONSTRAINT "account_balance_snapshots_account_id_treasury_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."treasury_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_accounts" ADD CONSTRAINT "treasury_accounts_entity_id_treasury_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."treasury_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_entities" ADD CONSTRAINT "treasury_entities_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_events" ADD CONSTRAINT "ingestion_events_batch_id_ingestion_batches_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."ingestion_batches"("batch_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_rules" ADD CONSTRAINT "match_rules_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_breaks" ADD CONSTRAINT "reconciliation_breaks_assigned_to_user_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ml_guardrail_checks" ADD CONSTRAINT "ml_guardrail_checks_run_id_ml_scoring_runs_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ml_scoring_runs"("run_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ml_guardrail_checks" ADD CONSTRAINT "ml_guardrail_checks_checked_by_user_id_fk" FOREIGN KEY ("checked_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ml_scoring_runs" ADD CONSTRAINT "ml_scoring_runs_model_id_ml_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."ml_models"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realtime_notifications" ADD CONSTRAINT "realtime_notifications_recipient_user_id_user_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alert_sla_category_severity_idx" ON "alert_sla_policies" USING btree ("category","severity");--> statement-breakpoint
CREATE INDEX "case_event_case_time_idx" ON "case_events" USING btree ("case_id","created_at");--> statement-breakpoint
CREATE INDEX "case_event_actor_idx" ON "case_events" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invitation_organizationId_idx" ON "invitation" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "invitation_email_idx" ON "invitation" USING btree ("email");--> statement-breakpoint
CREATE INDEX "member_organizationId_idx" ON "member" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "member_userId_idx" ON "member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "audit_checkpoint_time_idx" ON "audit_checkpoints" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "compliance_report_type_time_idx" ON "compliance_reports" USING btree ("report_type","created_at");--> statement-breakpoint
CREATE INDEX "briefing_citation_briefing_idx" ON "briefing_citations" USING btree ("briefing_id");--> statement-breakpoint
CREATE INDEX "briefing_citation_sop_idx" ON "briefing_citations" USING btree ("sop_id");--> statement-breakpoint
CREATE INDEX "copilot_briefing_case_idx" ON "copilot_briefings" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "copilot_briefing_user_time_idx" ON "copilot_briefings" USING btree ("requested_by","created_at");--> statement-breakpoint
CREATE INDEX "model_threshold_key_idx" ON "model_thresholds" USING btree ("key");--> statement-breakpoint
CREATE INDEX "operator_feedback_case_idx" ON "operator_feedback" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "operator_feedback_actor_idx" ON "operator_feedback" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "retraining_signal_case_idx" ON "retraining_signals" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "retraining_signal_applied_idx" ON "retraining_signals" USING btree ("applied");--> statement-breakpoint
CREATE UNIQUE INDEX "entity_relationship_pair_unique" ON "entity_relationships" USING btree ("from_entity_id","to_entity_id","relationship_type");--> statement-breakpoint
CREATE INDEX "entity_relationship_from_idx" ON "entity_relationships" USING btree ("from_entity_id");--> statement-breakpoint
CREATE INDEX "entity_relationship_to_idx" ON "entity_relationships" USING btree ("to_entity_id");--> statement-breakpoint
CREATE INDEX "graph_alert_entity_time_idx" ON "graph_correlation_alerts" USING btree ("entity_id","created_at");--> statement-breakpoint
CREATE INDEX "graph_alert_tx_idx" ON "graph_correlation_alerts" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "graph_alert_status_idx" ON "graph_correlation_alerts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "task_user_id_idx" ON "task" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "alert_case_entity_idx" ON "alert_cases" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "alert_case_status_idx" ON "alert_cases" USING btree ("status");--> statement-breakpoint
CREATE INDEX "anomaly_entity_idx" ON "anomaly_assessments" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "audit_resource_idx" ON "audit_events" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "cash_tx_entity_idx" ON "cash_transactions" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "cash_tx_account_idx" ON "cash_transactions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "forecast_account_idx" ON "liquidity_forecasts" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "recon_tx_idx" ON "reconciliation_matches" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "balance_snapshot_account_time_idx" ON "account_balance_snapshots" USING btree ("account_id","snapshot_at");--> statement-breakpoint
CREATE INDEX "treasury_account_entity_idx" ON "treasury_accounts" USING btree ("entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "treasury_account_entity_number_unique" ON "treasury_accounts" USING btree ("entity_id","account_number");--> statement-breakpoint
CREATE INDEX "treasury_entity_org_idx" ON "treasury_entities" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "treasury_entity_lei_unique" ON "treasury_entities" USING btree ("lei");--> statement-breakpoint
CREATE INDEX "ingestion_batch_entity_idx" ON "ingestion_batches" USING btree ("entity_id","received_at");--> statement-breakpoint
CREATE INDEX "ingestion_batch_status_idx" ON "ingestion_batches" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ingestion_event_batch_idx" ON "ingestion_events" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "ingestion_event_tx_idx" ON "ingestion_events" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "ingestion_event_entity_idx" ON "ingestion_events" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "match_rule_active_priority_idx" ON "match_rules" USING btree ("is_active","priority");--> statement-breakpoint
CREATE INDEX "recon_break_entity_status_idx" ON "reconciliation_breaks" USING btree ("entity_id","status");--> statement-breakpoint
CREATE INDEX "recon_break_tx_idx" ON "reconciliation_breaks" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "recon_break_assignee_idx" ON "reconciliation_breaks" USING btree ("assigned_to");--> statement-breakpoint
CREATE UNIQUE INDEX "recon_break_break_unique" ON "reconciliation_breaks" USING btree ("break_id");--> statement-breakpoint
CREATE INDEX "reference_entry_entity_idx" ON "reference_entries" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "reference_entry_status_idx" ON "reference_entries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reference_entry_account_date_idx" ON "reference_entries" USING btree ("account_id","value_date");--> statement-breakpoint
CREATE INDEX "forecast_conf_account_idx" ON "forecast_confidence" USING btree ("account_id","created_at");--> statement-breakpoint
CREATE INDEX "guardrail_run_idx" ON "ml_guardrail_checks" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "guardrail_briefing_idx" ON "ml_guardrail_checks" USING btree ("briefing_id");--> statement-breakpoint
CREATE INDEX "guardrail_passed_idx" ON "ml_guardrail_checks" USING btree ("passed");--> statement-breakpoint
CREATE UNIQUE INDEX "ml_model_name_version_unique" ON "ml_models" USING btree ("name","version");--> statement-breakpoint
CREATE INDEX "ml_model_kind_active_idx" ON "ml_models" USING btree ("kind","is_active");--> statement-breakpoint
CREATE INDEX "ml_run_entity_time_idx" ON "ml_scoring_runs" USING btree ("entity_id","created_at");--> statement-breakpoint
CREATE INDEX "ml_run_tx_idx" ON "ml_scoring_runs" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "ml_run_kind_idx" ON "ml_scoring_runs" USING btree ("kind","created_at");--> statement-breakpoint
CREATE INDEX "realtime_notif_channel_time_idx" ON "realtime_notifications" USING btree ("channel","created_at");--> statement-breakpoint
CREATE INDEX "realtime_notif_recipient_idx" ON "realtime_notifications" USING btree ("recipient_user_id");