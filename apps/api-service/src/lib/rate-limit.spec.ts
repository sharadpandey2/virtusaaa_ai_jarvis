import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const incrMock = vi.fn();
const expireMock = vi.fn();
const ttlMock = vi.fn();

vi.mock("./cache", () => ({
  redis: {
    incr: incrMock,
    expire: expireMock,
    ttl: ttlMock,
  },
}));

describe("checkRateLimit", () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = "test";
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it("allows requests under the limit", async () => {
    incrMock.mockResolvedValueOnce(1);
    expireMock.mockResolvedValueOnce(1);
    ttlMock.mockResolvedValueOnce(60);
    const { checkRateLimit } = await import("./rate-limit");

    const res = await checkRateLimit("user-1");
    expect(res.success).toBe(true);
    expect(res.remaining).toBe(59);
    expect(expireMock).toHaveBeenCalledWith("Cash-Liquidity:ratelimit:user-1", 60);
  });

  it("blocks requests over the limit", async () => {
    incrMock.mockResolvedValueOnce(61);
    ttlMock.mockResolvedValueOnce(45);
    const { checkRateLimit } = await import("./rate-limit");

    const res = await checkRateLimit("user-1");
    expect(res.success).toBe(false);
    expect(res.remaining).toBe(0);
  });

  it("fails open in non-production when Redis throws", async () => {
    incrMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const { checkRateLimit } = await import("./rate-limit");

    const res = await checkRateLimit("user-1");
    expect(res.success).toBe(true);
  });

  it("fails closed in production when Redis throws", async () => {
    process.env.NODE_ENV = "production";
    incrMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const { checkRateLimit } = await import("./rate-limit");

    const res = await checkRateLimit("user-1");
    expect(res.success).toBe(false);
    expect(res.remaining).toBe(0);
  });
});
