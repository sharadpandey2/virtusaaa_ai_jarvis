import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { checkRateLimit } from "./lib/rate-limit";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

const neonAuthUrl = process.env.BETTER_AUTH_URL ?? "";
const jwksUrl =
  process.env.NEON_AUTH_JWKS_URL ??
  (neonAuthUrl ? `${neonAuthUrl}/.well-known/jwks.json` : "");
const remoteJwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    let user: Record<string, unknown> | null = null;
    let sessionData: Record<string, unknown> | null = null;

    const authHeader = req.headers?.authorization;
    if (remoteJwks && typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      try {
        const { payload } = await jwtVerify(token, remoteJwks);
        user = {
          id: String(payload.sub ?? ""),
          email: payload.email,
          name: payload.name,
          role: typeof payload.role === "string" ? payload.role : undefined,
        };
        sessionData = { token, issuer: payload.iss };
      } catch {
        throw new UnauthorizedException("Invalid Neon Auth JWT");
      }
    } else if (req.headers?.cookie) {
      const res = await fetch(`${neonAuthUrl}/get-session`, {
        headers: { cookie: String(req.headers.cookie) },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          user?: Record<string, unknown>;
          session?: Record<string, unknown>;
        } | null;
        if (data?.user) {
          user = data.user;
          sessionData = data.session ?? null;
        }
      }
    }

    if (!user || !user.id) {
      throw new UnauthorizedException("Valid Neon Auth session or JWT required");
    }

    const rate = await checkRateLimit(String(user.id));
    if (!rate.success) {
      throw new HttpException("Rate limit exceeded", HttpStatus.TOO_MANY_REQUESTS);
    }

    req.user = user;
    req.session = sessionData;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = typeof user.role === "string" ? user.role : "";
      if (!userRole || !requiredRoles.includes(userRole)) {
        throw new ForbiddenException(
          `Role '${userRole || "none"}' is not authorized for this resource`,
        );
      }
    }

    return true;
  }
}
