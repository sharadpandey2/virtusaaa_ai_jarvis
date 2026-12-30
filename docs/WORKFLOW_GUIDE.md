# VIRTUS AI — Simple Workflow & Demo Guide

This guide explains **every page**, **how the 4 roles talk to each other**, **each workflow in plain English**, and **how to answer tough judge questions** about cash & liquidity.

---

## 1. Which Page Shows What Data (Simple Table)

### Entry & Shared Pages
| Page | What It Shows (Simple Language) |
| :--- | :--- |
| **`/login`** | Role selector hub with 4 treasury roles + Admin login. |
| **`/login/[role]`** | Dedicated login screen for one role, with permissions list and **Sandbox Mode** button to preview the dashboard. |
| **`/overview`** | Control Tower summary across all desks. |
| **`/shared/exceptions`** | Open exceptions and breaks shared across roles. |
| **`/shared/ai-copilot`** | AI Copilot chat box that gives grounded treasury briefings using live metrics and cited SOPs (`SOP-LIQ-001`, `SOP-FRD-002`, `SOP-FX-003`). |
| **`/shared/notifications`** | Alerts and cross-role updates waiting for attention. |
| **`/admin`** | Administrator access & user/workspace management. |

### Role 1: Intraday Liquidity Manager (`/treasury/*`) — *Front Office*
*Goal: Make sure the bank always has enough real cash in every account and never hits a costly overdraft.*
| Page | What It Shows |
| :--- | :--- |
| **`/treasury/dashboard`** | Total Cash Position, Available Liquidity, Projected Shortfall, Intraday Liquidity Curve chart, Nostro & Custody accounts table, plus **Run Forecast**, **Request Repo Funding**, **Sweep**, and **Flag** buttons. |
| **`/treasury/cash-position`** | Detailed cash balance ladder across banks and currencies. |
| **`/treasury/liquidity`** | Shortfall forecast and stress-test scenarios. |
| **`/treasury/bcbs248`** | Regulatory BCBS 248 intraday liquidity metrics, breaches, and resubmissions. |
| **`/treasury/funding`** | Funding options (repo drawdowns, sweeps) and approval audit log. |
| **`/treasury/anomalies`** | Unusual cash movements flagged by the Isolation Forest ML model. |

### Role 2: Nostro Reconciliation Analyst (`/reconciliation/*`) — *Middle Office*
*Goal: Compare our internal books (SAP/Kyriba) with actual bank statements (SWIFT MT / ISO 20022) and fix mismatches ("breaks").*
| Page | What It Shows |
| :--- | :--- |
| **`/reconciliation/dashboard`** | Auto-Match Rate, Open Cash Breaks, Active Ingestion Feeds (SWIFT Alliance, ISO 20022, SAP/Kyriba), Breaks Requiring Investigation, Live Alert Cases, plus **Re-sync**, **Resolve**, and **Escalate** buttons. |
| **`/reconciliation/investigations`** | Full break queue for researching unmatched transactions. |
| **`/reconciliation/matching`** | Side-by-side matching and manual break resolution tools. |
| **`/reconciliation/threading`** | Related events grouped together so analysts can trace root causes. |
| **`/reconciliation/copilot`** | Draft AI explanations and escalations for tricky breaks. |
| **`/reconciliation/feedback`** | Past outcomes & retraining candidates used to improve ML models. |

### Role 3: Treasury Operations Specialist (`/settlements/*`) — *Middle / Back Office*
*Goal: Make sure outgoing payments go out accurately and on time before strict market cut-off deadlines.*
| Page | What It Shows |
| :--- | :--- |
| **`/settlements/dashboard`** | Market Cut-off Windows (Fedwire, CHAPS UK, TARGET2), Dual-Control Payment Release Queue, Live Kafka Feed (Send sample / high-value payment), plus **Request Funds** and **Notify Recon** buttons. |
| **`/settlements/cutoff-queue`** | Payments ranked by remaining minutes before cut-off. |
| **`/settlements/upstream-failures`** | Expected incoming payments that failed or were delayed upstream. |
| **`/settlements/payments`** | Payment execution list and statuses. |
| **`/settlements/cutoffs`** | Workflow queue across payment rails. |
| **`/settlements/disposition`** | Decide whether an issue is a *True Break* or *Benign Delay* and route to Treasury or Recon. |
| **`/settlements/remediation`** | Multi-step approval workflow (Submit → 1st Sign-off → 2nd Sign-off). |
| **`/settlements/evidence`** | Supporting documents, reason codes, and audit evidence. |
| **`/settlements/patterns`** | Recurring failure patterns fed back into monitoring. |

### Role 4: Risk Controller (`/risk/*`) — *Risk Office*
*Goal: Protect the bank from limit breaches, fraud/anomalies, model drift, and compliance violations.*
| Page | What It Shows |
| :--- | :--- |
| **`/risk/dashboard`** | Policies in Breach, Escalations Awaiting Sign-Off, Open Compliance Findings, High-Severity Risk Triage, Live Alert Cases, plus **Broadcast Audit Check**, **Clear Policy Limits**, **Approve**, and **Return** buttons. |
| **`/risk/exposure`** | Root-cause graph and counterparty exposure analysis. |
| **`/risk/compliance`** | Control status and open compliance findings. |
| **`/risk/audit`** | Immutable audit trail of user and system actions. |
| **`/risk/governance`** | Policy rules, limits, and override approvals. |
| **`/risk/model-risk`** | ML model health and feature drift monitoring. |
| **`/risk/reporting`** | BCBS 248 regulatory report packs. |
| **`/risk/stress-testing`** | Stress-test scenarios and validation status. |
| **`/risk/audit-review`** | Segregation of Duties (SoD) checks and audit reviews. |
| **`/risk/escalations`** | Final sign-off queue for high-risk exceptions. |

---

## 2. How the System Coordinates Across All 4 Roles

Think of **VIRTUS AI** as a control room where 4 desks work on the **same live truth**:

1. **Instant UI Handoffs (Cross-Role Bus)** — When someone clicks an action button (e.g., *Request Repo Funding*, *Escalate*, *Notify Recon*, *Broadcast Audit Check*), `cross-role-bus.ts` broadcasts the event immediately to other open tabs via `BroadcastChannel` + `localStorage`. The receiving desk sees it in the **Live Cross-Role Handoffs** banner with an **Ack** button.
2. **Shared Backend State (Postgres + API)** — All 38 workspace actions go through `POST /api/workspaces/[workspace]` and persist to Neon Postgres (`83` tables), so refreshing or switching logins preserves every decision.
3. **Event Streaming & Alerts (Kafka + Redis + WS Gateway)** — Transactions flow into Kafka (`10` topics under `cash-liquidity.*`), workers score anomalies & match payments, Redis handles caching/pub-sub, and `ws-gateway` (`3009`) pushes live updates to connected dashboards.
4. **AI & ML Workers (`ml-workers` on `8081`)** —
   - **Isolation Forest** flags suspicious transactions (amount, velocity, risk score, off-hours, cross-border).
   - **GBDT Quantile Forecaster** predicts future hourly cash balances and breach probability.
   - **AI Copilot** retrieves SOPs and verifies every number before showing a draft briefing.

---

## 3. Core Workflows (Step-by-Step in Plain English)

### A. Intraday Liquidity Workflow
1. **Liquidity Manager** checks `/treasury/dashboard` and sees a projected shortfall.
2. Clicks **Run Forecast** (updates curve & notifies Risk Controller).
3. Chooses a fix:
   - **Sweep**: moves idle cash from a surplus Nostro account into the short account.
   - **Request Repo Funding**: asks for an intraday repo drawdown.
4. **Settlements** receives the handoff and executes before cut-off.
5. **Risk** monitors BCBS 248 buffer compliance.

### B. Reconciliation Break Workflow
1. Bank statement (SWIFT/ISO 20022) arrives and doesn't match the internal ledger.
2. **Recon Analyst** checks `/reconciliation/dashboard` and clicks **Re-sync** to pull the latest feed.
3. Investigates the break:
   - If resolved → clicks **Resolve** (updates Liquidity Manager).
   - If suspicious or high-value → clicks **Escalate** (sends to Risk Controller).
4. Saves feedback so ML models learn from the analyst's decision.

### C. Dual-Control Payment Release Workflow
1. A high-value payment enters the **Dual-Control Payment Release Queue** on `/settlements/dashboard`.
2. Maker prepares/validates the payment; Checker confirms funding and cut-off time.
3. Two separate approvals prevent accidental or fraudulent large transfers.
4. Release is logged permanently in the Risk **Audit Trail**.

### D. Risk & Compliance Escalation Workflow
1. An anomaly (from Isolation Forest) or policy breach arrives at `/risk/dashboard`.
2. **Risk Controller** reviews the amount, policy, and root cause.
3. Clicks **Approve** (allows override & notifies Settlements) or **Return** (sends back to Recon for more evidence).
4. Clicks **Broadcast Audit Check** when regulatory verification is needed across all 3 desks.

---

## 4. Deep Dive: Expected Funds Didn't Arrive From Org A, But We Must Pay Org B!

**The Problem:**
Org A was supposed to send us \$5M. We planned to use that \$5M to pay Org B before the **15:00 UTC Fedwire cut-off**. Org A's money **did not arrive**. Now Settlements **cannot blindly send the payment** (we'd hit an overdraft, violate BCBS 248 limits, or fail the transfer).

**How VIRTUS AI Handles It (5 Simple Steps):**
1. **HOLD (Settlements — `/settlements/dashboard`)**
   - Sees the outgoing Org B payment is underfunded and marks the incoming miss in `/settlements/upstream-failures`.
   - Clicks **`Request Funds`** (alerts **Liquidity Manager**) and **`Notify Recon`** (alerts **Recon Analyst**).
2. **INVESTIGATE (Recon — `/reconciliation/dashboard`)**
   - Clicks **`Re-sync`** on SWIFT / ISO 20022 feeds to check if Org A's wire is simply delayed, stuck in screening, or rejected.
   - If it's missing or a true break, clicks **`Escalate`** so Risk & Treasury know not to count on that cash today.
3. **COVER THE GAP (Liquidity Manager — `/treasury/dashboard`)**
   - Checks **Available Liquidity** across other Nostro accounts (Deutsche Bank, Barclays, Citibank, JPMorgan).
   - Either clicks **`Sweep`** (pulls idle cash from a surplus account) **OR** clicks **`Request Repo Funding`** (short-term intraday borrowing) to cover the exact \$5M gap.
4. **APPROVE & AUDIT (Risk Controller — `/risk/dashboard`)**
   - Checks whether the temporary bridge funding breaches **BCBS 248** limits or counterparty caps.
   - Clicks **`Approve`** (sending clearance back to Settlements) and broadcasts an audit checkpoint so every step is recorded for regulators.
5. **RELEASE ON TIME (Settlements — `/settlements/dashboard`)**
   - Once the sweep or repo funds land, **two operators approve** the transfer in the **Dual-Control Payment Release Queue**.
   - **Result:** Org B gets paid **before cut-off**, no overdraft penalty, and Org A's late wire is tracked separately until it settles.

---

## 5. Similar Cash & Liquidity Q&A (For Judges!)

**Q1: What if we miss a market cut-off (Fedwire / CHAPS / TARGET2)?**
> The system sorts payments by `slaMinutes` remaining. If a payment is at risk, Settlements flags it, alerts Treasury for emergency funding, or re-routes/rolls the payment to the next value date while logging an audit exception and notifying the counterparty.

**Q2: What if a bank suddenly sends a huge unusual payment at 2:00 AM?**
> Our **Isolation Forest** ML model (`ml-workers`) scores amount, 1-hour velocity, counterparty risk, off-hours timing, and cross-border status. It flags the payment as an anomaly (`is_anomaly: true`), blocks automatic release, and sends an alert case to Risk for dual-control human review (`SOP-FRD-002`).

**Q3: What is the difference between a "Benign Delay" and a "True Break"?**
> A **Benign Delay** is a timing difference (e.g., bank statement hasn't updated yet, money arrives in minutes). A **True Break** is a real mismatch (wrong amount, missing wire, duplicate payment, or rejected instruction) that needs remediation or funding action.

**Q4: Why do we use Dual-Control (Maker-Checker) on payments?**
> So no single person can accidentally or maliciously release a multi-million-dollar payment or override a compliance limit. One person initiates, a second authorized person approves, and both signatures are logged in the immutable audit trail.

**Q5: How do you prevent the AI Copilot from making up fake numbers (hallucinations)?**
> Every Copilot briefing goes through a **numeric verification guardrail** (`numeric_verification`). It checks every number in the AI's response against verified live metrics and cited SOPs. If an ungrounded number appears, the guardrail blocks it (`policy_action` / `guardrail_passed: false`).

**Q6: What is BCBS 248 and why does it matter?**
> BCBS 248 is the Basel Committee's standard for monitoring **intraday liquidity**. Banks must prove they know their real-time cash positions, peak funding needs, and buffer breaches throughout the day—not just at end-of-day.

**Q7: What happens if Org A's money finally arrives the next morning after we used Repo Funding?**
> Recon matches Org A's incoming wire against the open break and closes it. Liquidity Manager uses that incoming cash to repay/unwind the intraday repo borrowing, minimizing interest cost while keeping balances reconciled.

**Q8: What if two banks have a mismatch in different currencies (e.g., EUR surplus, USD shortfall)?**
> Liquidity Manager views balances across corridors (`USD`, `EUR`, `GBP`, `INR`), monitors FX corridor limits, and coordinates an FX swap or cross-border corridor sweep before cut-off—leaving the audit trail visible to Risk.
