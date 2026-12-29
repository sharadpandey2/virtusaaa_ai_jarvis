import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtVerifier } from './jwt-verifier.js';
import type { Socket } from 'socket.io';

export interface AuthContext {
  __brand: 'AuthContext';
  userId: string;
  email?: string;
  name?: string;
  role: string;
}

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtVerifier) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket & { authContext?: AuthContext }>();
    const cookie = client.handshake?.headers?.cookie;
    const token =
      client.handshake?.auth?.token ??
      extractSessionTokenFromCookie(String(cookie ?? ''));

    if (!token) {
      throw new UnauthorizedException('Valid Neon Auth session or JWT required');
    }

    const payload = await this.jwt.verify(token);
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Invalid Neon Auth JWT');
    }

    const ctx: AuthContext = {
      __brand: 'AuthContext',
      userId: String(payload.sub),
      email: payload.email as string | undefined,
      name: payload.name as string | undefined,
      role: (payload.role as string) ?? 'recon-analyst',
    };

    client.authContext = ctx;
    (globalThis as any).__wsLastAuthContext = ctx;

    return true;
  }
}

function extractSessionTokenFromCookie(cookie: string): string | undefined {
  if (!cookie) return undefined;
  const m = cookie.match(/better-auth\.session_token=([^;]+)/);
  return m ? m[1] : undefined;
}
