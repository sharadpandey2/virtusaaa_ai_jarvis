import { NextResponse } from "next/server";
import { listLiveTransactions } from "@Cash-Liquidity/db/live-transactions";
import { publishRawIngestion } from "@/lib/kafka-producer";
import { resolveWorkspaceActor } from "@/lib/workspace-actor";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

type Preset = "standard" | "high_value";

function buildSampleTransaction(preset: Preset): Record<string, unknown> {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const entityId = "ENT-DEMO";
  if (preset === "high_value") {
    return {
      transactionId: `LIVE-HV-${now}`,
      entityId,
      accountId: "NOSTRO-USD-0014",
      amount: 2_400_000,
      currency: "USD",
      direction: "DEBIT",
      valueDate: today,
      sourceFormat: "JSON",
    };
  }
  return {
    transactionId: `LIVE-STD-${now}`,
    entityId,
    accountId: "NOSTRO-EUR-0089",
    amount: 240_000,
    currency: "USD",
    direction: "DEBIT",
    valueDate: today,
    counterparty: "BNP Paribas Paris",
    sourceFormat: "JSON",
  };
}

/** Recent Kafka-normalized transactions saved by worker-service. */
export async function GET() {
  const access = await resolveWorkspaceActor({
    requiredRole: "settlements-specialist",
    label: "settlements live feed",
  });
  if ("response" in access) return access.response;

  try {
    const transactions = await listLiveTransactions(15);
    return NextResponse.json({ transactions }, { headers: NO_STORE });
  } catch (error) {
    console.error("[settlements/live] read failed", error);
    return NextResponse.json(
      { error: "Could not read live transactions from the shared database." },
      { status: 503, headers: NO_STORE },
    );
  }
}

/** Publish one sample raw transaction to Kafka for the worker pipeline. */
export async function POST(request: Request) {
  const access = await resolveWorkspaceActor({
    requiredRole: "settlements-specialist",
    label: "settlements live feed",
  });
  if ("response" in access) return access.response;

  let preset: Preset = "standard";
  try {
    const body = (await request.json()) as { preset?: unknown };
    if (body?.preset === "high_value") preset = "high_value";
  } catch {
    // Empty body uses the standard sample.
  }

  const transaction = buildSampleTransaction(preset);
  try {
    const result = await publishRawIngestion({
      entityId: String(transaction.entityId),
      format: "JSON",
      transaction,
    });
    return NextResponse.json({ ...result, transaction }, { headers: NO_STORE });
  } catch (error) {
    console.error("[settlements/live] publish failed", error);
    return NextResponse.json(
      {
        error:
          "Kafka broker is not reachable. Start Kafka on localhost:9092, then try again.",
      },
      { status: 503, headers: NO_STORE },
    );
  }
}
