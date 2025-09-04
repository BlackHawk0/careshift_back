import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

@Injectable()
export class AdminGuard implements CanActivate {
  private readonly jwtGuard = new JwtAuthGuard();

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    // 1) Require valid JWT
    const ok = (await this.jwtGuard.canActivate(ctx)) as boolean;
    if (!ok) return false;

    // 2) Check for admin-ish role
    const req = ctx
      .switchToHttp()
      .getRequest<{ user?: { roles?: string[] } }>();
    const user = req.user as { roles?: string[] } | undefined;

    if (!user?.roles?.length) throw new ForbiddenException('Missing roles');

    const allowed = new Set(['admin', 'super_admin']);
    const has = user.roles.some((r) => allowed.has(r));
    if (!has) throw new ForbiddenException('Admin access required');

    return true;
  }
}
