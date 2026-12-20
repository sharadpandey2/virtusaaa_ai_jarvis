import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { auth } from "@Cash-Liquidity/auth";
import { fromNodeHeaders } from "better-auth/node";
import { checkRateLimit } from "./lib/rate-limit";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      throw new UnauthorizedException("Valid Better Auth session required");
    }

    const rate = await checkRateLimit(session.user.id);
    if (!rate.success) {
      throw new HttpException("Rate limit exceeded", HttpStatus.TOO_MANY_REQUESTS);
    }

    req.user = session.user;
    req.session = session.session;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      const userRole = String((session.user as { role?: string }).role ?? "recon-analyst");
      if (!requiredRoles.includes(userRole)) {
        throw new ForbiddenException(`Role '${userRole}' is not authorized for this resource`);
      }
    }

    return true;
  }
}
