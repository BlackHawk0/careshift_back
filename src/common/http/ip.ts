import type { Request } from 'express';

export function getClientIp(req: Request): string {
  const xf = req.headers['x-forwarded-for'];
  const first = (Array.isArray(xf) ? xf[0] : xf)?.split(',')[0]?.trim();
  return first || req.ip || '';
}
