import { XMLParser } from "fast-xml-parser";
import type { CanonicalTransaction } from "@Cash-Liquidity/kafka-contracts";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
});

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function parseCamt053(
  xmlContent: string,
  entityId: string,
): CanonicalTransaction[] {
  const parsed = xmlParser.parse(xmlContent) as Record<string, any>;
  const doc = parsed["Document"]?.["BkToCstmrStmt"];
  const statements = asArray(doc?.["Stmt"]);
  const results: CanonicalTransaction[] = [];

  for (const stmt of statements) {
    const accountId =
      String(stmt?.["Acct"]?.["Id"]?.["IBAN"] ?? stmt?.["Acct"]?.["Id"]?.["Othr"]?.["Id"] ?? "UNKNOWN");
    const entries = asArray(stmt?.["Ntry"]);

    for (const [idx, ntry] of entries.entries()) {
      const amtObj = ntry?.["Amt"];
      const rawAmount =
        typeof amtObj === "object" && amtObj !== null ? amtObj["#text"] : amtObj;
      const currency =
        typeof amtObj === "object" && amtObj !== null
          ? String(amtObj["@_Ccy"] ?? "USD")
          : "USD";
      const cdtDbtInd = String(ntry?.["CdtDbtInd"] ?? "CRDT").toUpperCase();
      const direction: "CREDIT" | "DEBIT" =
        cdtDbtInd === "DBIT" ? "DEBIT" : "CREDIT";
      const valueDate = String(
        ntry?.["ValDt"]?.["Dt"] ?? ntry?.["BookgDt"]?.["Dt"] ?? new Date().toISOString().slice(0, 10),
      );
      const txId = String(ntry?.["NtryRef"] ?? `${accountId}-${valueDate}-${idx}`);

      results.push({
        transactionId: txId,
        entityId,
        accountId,
        amount: Number(rawAmount ?? 0),
        currency,
        direction,
        valueDate,
        sourceFormat: "ISO20022_CAMT053",
      });
    }
  }

  return results;
}

export function parseMt940(
  statement: string,
  entityId: string,
): CanonicalTransaction[] {
  const lines = statement.split(/\r?\n/);
  let accountId = "UNKNOWN";
  let currency = "USD";
  const results: CanonicalTransaction[] = [];
  let seq = 0;

  for (const line of lines) {
    if (line.startsWith(":25:")) {
      accountId = line.slice(4).trim() || "UNKNOWN";
    } else if (line.startsWith(":60F:") || line.startsWith(":60M:")) {
      const body = line.slice(5).trim();
      if (body.length >= 10) {
        currency = body.slice(7, 10);
      }
    } else if (line.startsWith(":61:")) {
      const match = /^:61:(\d{6})(?:\d{4})?(C|D|RC|RD)([\d,]+)/.exec(line.trim());
      if (!match) continue;
      const [, yymmdd, indicator, rawAmt] = match;
      const direction: "CREDIT" | "DEBIT" =
        indicator?.startsWith("D") || indicator === "RD" ? "DEBIT" : "CREDIT";
      const amount = Number((rawAmt ?? "0").replace(",", "."));
      const valueDate = yymmdd
        ? `20${yymmdd.slice(0, 2)}-${yymmdd.slice(2, 4)}-${yymmdd.slice(4, 6)}`
        : new Date().toISOString().slice(0, 10);
      seq += 1;

      results.push({
        transactionId: `mt940-${accountId}-${seq}`,
        entityId,
        accountId,
        amount,
        currency,
        direction,
        valueDate,
        sourceFormat: "SWIFT_MT940",
      });
    }
  }

  return results;
}

/**
 * Parses tag=value FIX protocol messages (e.g., 35=8 ExecutionReport / 11=ClOrdID, 1=Account, 15=Currency, 38=OrderQty, 54=Side).
 */
export function parseFixMessage(fixContent: string, entityId: string): CanonicalTransaction[] {
  const fields = new Map<string, string>();
  for (const token of fixContent.split(/\x01|\|/)) {
    const eqIdx = token.indexOf("=");
    if (eqIdx > 0) {
      fields.set(token.slice(0, eqIdx).trim(), token.slice(eqIdx + 1).trim());
    }
  }
  const amount = Number(fields.get("38") ?? fields.get("32") ?? 0);
  const side = fields.get("54") ?? "1";
  return [
    {
      transactionId: fields.get("11") ?? fields.get("17") ?? `fix-${Date.now()}`,
      entityId,
      accountId: fields.get("1") ?? "FIX-ACCOUNT",
      amount: Number.isFinite(amount) ? Math.abs(amount) : 0,
      currency: (fields.get("15") ?? "USD").slice(0, 3).toUpperCase(),
      direction: side === "2" || side === "5" ? "DEBIT" : "CREDIT",
      valueDate: new Date().toISOString().slice(0, 10),
      counterparty: fields.get("49"),
      sourceFormat: "FIX",
    },
  ];
}

/**
 * Parses FpML XML cashflow/trade messages into canonical transactions.
 */
export function parseFpml(fpmlContent: string, entityId: string): CanonicalTransaction[] {
  const parsed = xmlParser.parse(fpmlContent) as Record<string, any>;
  const payment = parsed["FpML"]?.["trade"]?.["payment"] ?? parsed["payment"] ?? {};
  const amt = payment["paymentAmount"] ?? {};
  return [
    {
      transactionId: String(payment["id"] ?? `fpml-${Date.now()}`),
      entityId,
      accountId: String(payment["payerAccountReference"]?.["@_href"] ?? "FPML-ACCOUNT"),
      amount: Math.abs(Number(amt["amount"] ?? 0)),
      currency: String(amt["currency"] ?? "USD").slice(0, 3).toUpperCase(),
      direction: "DEBIT",
      valueDate: String(payment["paymentDate"]?.["unadjustedDate"] ?? new Date().toISOString().slice(0, 10)),
      sourceFormat: "FPML",
    },
  ];
}

/**
 * Normalizes SAP / FIS / Kyriba ERP & TMS JSON payloads into canonical transactions.
 */
export function parseErpTmsRecord(rawJson: string, entityId: string): CanonicalTransaction[] {
  const record = JSON.parse(rawJson) as Record<string, unknown>;
  const amount = Number(record["amount"] ?? record["WRBTR"] ?? 0);
  const dir = String(record["direction"] ?? record["SHKZG"] ?? "CR").toUpperCase();
  return [
    {
      transactionId: String(record["transactionId"] ?? record["BELNR"] ?? `erp-${Date.now()}`),
      entityId,
      accountId: String(record["accountId"] ?? record["HKONT"] ?? "ERP-ACCOUNT"),
      amount: Number.isFinite(amount) ? Math.abs(amount) : 0,
      currency: String(record["currency"] ?? record["WAERS"] ?? "USD").slice(0, 3).toUpperCase(),
      direction: dir === "H" || dir === "DEBIT" || dir === "DR" ? "DEBIT" : "CREDIT",
      valueDate: String(record["valueDate"] ?? record["VALUT"] ?? new Date().toISOString().slice(0, 10)),
      counterparty: record["counterparty"] ? String(record["counterparty"]) : undefined,
      sourceFormat: "ERP_TMS",
    },
  ];
}
