import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export const CurrentUser = createParamDecorator(
  (_data, ctx: ExecutionContext) => {
    const req = ctx
      .switchToHttp()
      .getRequest<{ user?: { id: string; email: string; roles: string[] } }>();
    return req.user as
      | { id: string; email: string; roles: string[] }
      | undefined;
  },
);
