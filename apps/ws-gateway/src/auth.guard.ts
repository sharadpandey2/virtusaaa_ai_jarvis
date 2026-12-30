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
  role?: string;
}

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtVerifier) {}

  async authenticate(
    headers: Record<string, string | string[] | undefined>,
    explicitToken?: unknown,
  ): Promise<AuthContext> {
    const authHeader = headerValue(headers.authorization);
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;
    const cookieHeader = headerValue(headers.cookie);
    const token =
      (typeof explicitToken === 'string' && explicitToken.trim().length > 0
        ? explicitToken.trim()
        : undefined) ??
      bearerToken ??
      extractSessionTokenFromCookie(cookieHeader ?? '');

    if (token) {
      const payload = await this.jwt.verify(token);
      if (payload && payload.sub) {
        return {
          __brand: 'AuthContext',
          userId: String(payload.sub),
          email: typeof payload.email === 'string' ? payload.email : undefined,
          name: typeof payload.name === 'string' ? payload.name : undefined,
          role: typeof payload.role === 'string' ? payload.role : undefined,
        };
      }
    }

    const neonAuthUrl = process.env.BETTER_AUTH_URL ?? '';
    if (neonAuthUrl && cookieHeader) {
      try {
        const res = await fetch(`${neonAuthUrl}/get-session`, {
          headers: { cookie: cookieHeader },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            user?: Record<string, unknown>;
          } | null;
          if (data?.user?.id) {
            return {
              __brand: 'AuthContext',
              userId: String(data.user.id),
              email: typeof data.user.email === 'string' ? data.user.email : undefined,
              name: typeof data.user.name === 'string' ? data.user.name : undefined,
              role: typeof data.user.role === 'string' ? data.user.role : undefined,
            };
          }
        }
      } catch {
        // Fall through to UnauthorizedException below.
      }
    }

    throw new UnauthorizedException('Valid Neon Auth session or JWT required');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest<{
        headers?: Record<string, string | string[] | undefined>;
        authContext?: AuthContext;
      }>();
      req.authContext = await this.authenticate(req.headers ?? {});
      return true;
    }

    const client = context.switchToWs().getClient<
      Socket & { authContext?: AuthContext }
    >();
    const ctx = await this.authenticate(
      (client.handshake?.headers ?? {}) as Record<string, string | string[] | undefined>,
      client.handshake?.auth?.token,
    );
    client.authContext = ctx;
    return true;
  }
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join('; ');
  return undefined;
}

function extractSessionTokenFromCookie(cookie: string): string | undefined {
  if (!cookie) return undefined;
  const match = cookie.match(/better-auth\.session_token=([^;]+)/);
  return match ? match[1] : undefined;
}
