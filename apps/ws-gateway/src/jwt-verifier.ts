import { createRemoteJWKSet, jwtVerify } from 'jose';

export class JwtVerifier {
  private remoteJwks: ReturnType<typeof createRemoteJWKSet> | null;
  private neonAuthUrl: string;

  constructor() {
    this.neonAuthUrl = process.env.BETTER_AUTH_URL ?? '';
    const jwksUrl =
      process.env.NEON_AUTH_JWKS_URL ??
      (this.neonAuthUrl ? `${this.neonAuthUrl}/.well-known/jwks.json` : '');
    this.remoteJwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;
  }

  async verify(token: string): Promise<Record<string, unknown> | null> {
    if (!this.remoteJwks) {
      return null;
    }
    try {
      const { payload } = await jwtVerify(token, this.remoteJwks);
      return payload as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
