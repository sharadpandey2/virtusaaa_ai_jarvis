import { describe, expect, it, vi } from 'vitest';
import { StreamGateway } from './stream.gateway.js';

describe('StreamGateway', () => {
  it('attaches authContext on handleConnection when auth succeeds', async () => {
    const authCtx = { __brand: 'AuthContext' as const, userId: 'u1' };
    const authGuard = { authenticate: vi.fn().mockResolvedValue(authCtx) } as any;
    const appService = { events: vi.fn() } as any;
    const gateway = new StreamGateway(appService, authGuard);
    const client = {
      id: 'sock-1',
      handshake: { headers: {}, auth: { token: 'valid' } },
      disconnect: vi.fn(),
      authContext: undefined as unknown,
    };

    await gateway.handleConnection(client as any);

    expect(client.authContext).toEqual(authCtx);
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects client on handleConnection when auth fails', async () => {
    const authGuard = {
      authenticate: vi.fn().mockRejectedValue(new Error('unauthorized')),
    } as any;
    const appService = { events: vi.fn() } as any;
    const gateway = new StreamGateway(appService, authGuard);
    const client = {
      id: 'sock-2',
      handshake: { headers: {}, auth: {} },
      disconnect: vi.fn(),
    };

    await gateway.handleConnection(client as any);

    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});
