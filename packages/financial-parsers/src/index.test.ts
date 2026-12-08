import { describe, expect, it } from "vitest";
import { parseCamt053, parseMt940 } from "./index.js";

describe("financial-parsers", () => {
  it("parses ISO 20022 camt.053 entries", () => {
    const xml = `
      <Document>
        <BkToCstmrStmt>
          <Stmt>
            <Acct><Id><IBAN>DE89370400440532013000</IBAN></Id></Acct>
            <Ntry>
              <NtryRef>REF-001</NtryRef>
              <Amt Ccy="EUR">15000.25</Amt>
              <CdtDbtInd>CRDT</CdtDbtInd>
              <ValDt><Dt>2026-12-04</Dt></ValDt>
            </Ntry>
          </Stmt>
        </BkToCstmrStmt>
      </Document>
    `;
    const txs = parseCamt053(xml, "ent-eu");
    expect(txs).toHaveLength(1);
    expect(txs[0]?.amount).toBe(15000.25);
    expect(txs[0]?.currency).toBe("EUR");
    expect(txs[0]?.direction).toBe("CREDIT");
  });

  it("parses SWIFT MT940 :61: lines", () => {
    const mt940 = [
      ":25:ACCT-9988",
      ":60F:C261204USD100000,00",
      ":61:261204D2500,50NTRFNONREF",
    ].join("\n");
    const txs = parseMt940(mt940, "ent-us");
    expect(txs).toHaveLength(1);
    expect(txs[0]?.accountId).toBe("ACCT-9988");
    expect(txs[0]?.direction).toBe("DEBIT");
    expect(txs[0]?.amount).toBe(2500.5);
  });
});
