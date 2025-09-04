import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class ListStaffQueryDto {
  /**
   * Accepts: "roles", "permissions", or "roles,permissions".
   */
  @ApiPropertyOptional({
    description:
      'Relations to expand: "roles", "permissions", or "roles,permissions". ' +
      'You can also repeat the param (?expand=roles&expand=permissions).',
    oneOf: [
      { type: 'string', enum: ['roles', 'permissions', 'roles,permissions'] },
      {
        type: 'array',
        items: { type: 'string', enum: ['roles', 'permissions'] },
      },
    ],
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => {
    if (Array.isArray(value)) {
      const allowed = new Set(['roles', 'permissions']);
      const cleaned = value
        .map((v) => String(v).toLowerCase().trim())
        .filter((v) => allowed.has(v));
      return Array.from(new Set(cleaned)).join(',');
    }
    if (typeof value === 'string') {
      return value
        .toLowerCase()
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v === 'roles' || v === 'permissions')
        .join(',');
    }
    return undefined;
  })
  expand?: string;

  /**
   * Filter by active status ("true" | "false").
   */
  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsString()
  isActive?: 'true' | 'false';

  /**
   * Free-text search across firstName, lastName, email.
   */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  /**
   * Page size (1..100). Default 20.
   */
  @ApiPropertyOptional({ default: 20, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;

  /**
   * Offset (>= 0). Default 0.
   */
  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}
