import { describe, expect, it, vi } from "vitest";
import { assertTablesMigrated } from "./schema-guard";

describe("assertTablesMigrated", () => {
  it("passes when all tables exist", async () => {
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [
          { name: "tbl_ok_1", reg: "tbl_ok_1" },
          { name: "tbl_ok_2", reg: "tbl_ok_2" },
        ],
      }),
    };

    await expect(assertTablesMigrated(pool as any, ["tbl_ok_1", "tbl_ok_2"])).resolves.toBeUndefined();
  });

  it("throws descriptive error when tables are missing", async () => {
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [
          { name: "tbl_missing_1", reg: "tbl_missing_1" },
          { name: "tbl_missing_2", reg: null },
        ],
      }),
    };

    await expect(assertTablesMigrated(pool as any, ["tbl_missing_1", "tbl_missing_2"])).rejects.toThrow(
      "Missing tables: tbl_missing_2",
    );
  });
});
