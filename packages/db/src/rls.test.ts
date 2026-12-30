import { describe, expect, it, vi } from "vitest";
import { applyRlsContext, withRlsContext } from "./rls";

describe("rls", () => {
  it("sets local role and normalizes actor email in applyRlsContext", async () => {
    const query = vi.fn().mockResolvedValue({});
    await applyRlsContext({ query } as any, {
      workspace: "treasury",
      actorEmail: "  Alice@Example.COM ",
      actorAdmin: true,
      bypass: false,
    });

    expect(query).toHaveBeenNthCalledWith(1, "SET LOCAL ROLE app_runtime");
    expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("set_config"), [
      "treasury",
      "alice@example.com",
      "on",
      "off",
    ]);
  });

  it("commits on success and releases client in withRlsContext", async () => {
    const query = vi.fn().mockResolvedValue({});
    const release = vi.fn();
    const pool = { connect: vi.fn().mockResolvedValue({ query, release }) };

    const out = await withRlsContext(pool as any, { workspace: "risk" }, async () => "ok");

    expect(out).toBe("ok");
    expect(query).toHaveBeenCalledWith("BEGIN");
    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalled();
  });

  it("rolls back on error and rethrows in withRlsContext", async () => {
    const query = vi.fn().mockResolvedValue({});
    const release = vi.fn();
    const pool = { connect: vi.fn().mockResolvedValue({ query, release }) };

    await expect(
      withRlsContext(pool as any, { workspace: "risk" }, async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");

    expect(query).toHaveBeenCalledWith("ROLLBACK");
    expect(release).toHaveBeenCalled();
  });
});
