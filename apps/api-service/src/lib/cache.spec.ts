import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const getMock = vi.fn();
const setMock = vi.fn();

vi.mock("ioredis", () => ({
  Redis: class {
    on = vi.fn();
    get = getMock;
    set = setMock;
  },
}));

describe("cacheGetOrSet", () => {
  const originalEnv = process.env.NODE_ENV;
  const originalStrict = process.env.CACHE_STRICT;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = "test";
    delete process.env.CACHE_STRICT;
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    if (originalStrict === undefined) {
      delete process.env.CACHE_STRICT;
    } else {
      process.env.CACHE_STRICT = originalStrict;
    }
  });

  it("returns cached value on hit without calling fn", async () => {
    getMock.mockResolvedValueOnce(JSON.stringify({ ok: true }));
    const { cacheGetOrSet } = await import("./cache");
    const fn = vi.fn();

    const res = await cacheGetOrSet("k1", fn, 30);
    expect(res).toEqual({ ok: true });
    expect(fn).not.toHaveBeenCalled();
  });

  it("computes and caches value on miss", async () => {
    getMock.mockResolvedValueOnce(null);
    setMock.mockResolvedValueOnce("OK");
    const { cacheGetOrSet } = await import("./cache");
    const fn = vi.fn().mockResolvedValue({ count: 5 });

    const res = await cacheGetOrSet("k2", fn, 30);
    expect(res).toEqual({ count: 5 });
    expect(setMock).toHaveBeenCalledWith("k2", JSON.stringify({ count: 5 }), "EX", 30);
  });

  it("warns and falls back when Redis fails in dev", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    getMock.mockRejectedValueOnce(new Error("down"));
    setMock.mockRejectedValueOnce(new Error("down"));
    const { cacheGetOrSet } = await import("./cache");
    const fn = vi.fn().mockResolvedValue("fresh");

    const res = await cacheGetOrSet("k3", fn, 30);
    expect(res).toBe("fresh");
    expect(warnSpy).toHaveBeenCalledTimes(2);
    warnSpy.mockRestore();
  });

  it("rethrows when Redis fails in production with CACHE_STRICT=true", async () => {
    process.env.NODE_ENV = "production";
    process.env.CACHE_STRICT = "true";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    getMock.mockRejectedValueOnce(new Error("down"));
    const { cacheGetOrSet } = await import("./cache");
    const fn = vi.fn().mockResolvedValue("fresh");

    await expect(cacheGetOrSet("k4", fn, 30)).rejects.toThrow("down");
    expect(fn).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
