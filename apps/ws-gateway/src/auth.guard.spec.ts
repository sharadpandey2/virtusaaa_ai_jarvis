import { describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { WsAuthGuard } from './auth.guard.js';

function mockHttpContext(headers: Record<string, string | string[] | undefined> = {}) {
  const req: { headers: Record<string, string | string[] | undefined>; authContext?: unknown } = {
    headers,
  };
  return {
    req,
    context: {
      getType: () => 'http',
      switchToHttp: () => ({ getRequest: () => req }),
    } as any,
  };
}

function mockWsContext(
  headers: Record<string, string | string[] | undefined> = {},
  auth: Record<string, unknown> = {},
) {
  const client: {
    handshake: { headers: Record<string, string | string[] | undefined>; auth: Record<string, unknown> };
    authContext?: unknown;
  } = {
    handshake: { headers, auth },
  };
  return {
    client,
    context: {
      getType: () => 'ws',
      switchToWs: () => ({ getClient: () => client }),
    } as any,
  };
}

describe('WsAuthGuard', () => {
  it('authenticates HTTP/SSE requests with a valid Bearer JWT and omits missing role', async () => {
    const jwt = {
      verify: vi.fn().mockResolvedValue({ sub: 'u1', email: 'u1@example.com' }),
    } as any;
    const guard = new WsAuthGuard(jwt);
    const { req, context } = mockHttpContext({ authorization: 'Bearer valid-jwt' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.authContext).toEqual({
      __brand: 'AuthContext',
      userId: 'u1',
      email: 'u1@example.com',
      name: undefined,
      role: undefined,
    });
    expect((globalThis as Record<string, unknown>).__wsLastAuthContext).toBeUndefined();
  });

  it('rejects HTTP/SSE requests with no token or session', async () => {
    const jwt = { verify: vi.fn().mockResolvedValue(null) } as any;
    const guard = new WsAuthGuard(jwt);
    const { context } = mockHttpContext();

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('authenticates WebSocket requests with handshake.auth.token', async () => {
    const jwt = {
      verify: vi.fn().mockResolvedValue({ sub: 'u2', role: 'liquidity-manager' }),
    } as any;
    const guard = new WsAuthGuard(jwt);
    const { client, context } = mockWsContext({}, { token: 'ws-jwt' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(client.authContext).toEqual({
      __brand: 'AuthContext',
      userId: 'u2',
      email: undefined,
      name: undefined,
      role: 'liquidity-manager',
    });
  });

  it('rejects WebSocket requests with invalid token', async () => {
    const jwt = { verify: vi.fn().mockResolvedValue(null) } as any;
    const guard = new WsAuthGuard(jwt);
    const { context } = mockWsContext({}, { token: 'bad-jwt' });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });
});
