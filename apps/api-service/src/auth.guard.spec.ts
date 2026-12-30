import { describe, expect, it, vi } from "vitest";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "./auth.guard";

function mockContext(headers: Record<string, string> = {}) {
  const req = { headers, user: undefined, session: undefined };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as any;
}

describe("AuthGuard", () => {
  it("rejects requests without a session or bearer token", async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue([]) } as any;
    const guard = new AuthGuard(reflector);
    await expect(guard.canActivate(mockContext())).rejects.toThrow(UnauthorizedException);
  });

  it("denies access when required role is missing", async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(["liquidity-manager"]),
    } as any;
    const guard = new AuthGuard(reflector);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ user: { id: "u1" }, session: { id: "s1" } }),
      }),
    );

    await expect(
      guard.canActivate(mockContext({ cookie: "better-auth.session_token=abc" })),
    ).rejects.toThrow(ForbiddenException);

    vi.unstubAllGlobals();
  });
});
