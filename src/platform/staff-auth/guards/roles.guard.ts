import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = ctx
      .switchToHttp()
      .getRequest<{ user?: { roles?: string[] } }>();
    const user = req.user as { roles?: string[] } | undefined;

    if (!user?.roles?.length) throw new ForbiddenException('Missing roles');
    const ok = required.some((r) => user.roles!.includes(r));
    if (!ok)
      throw new ForbiddenException(`Requires role: ${required.join(', ')}`);

    return true;
  }
}
