import { Type, Transform } from 'class-transformer';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListRolesQueryDto {
  /**
   * Comma-separated list (or repeated query params) of relations to expand.
   * Accepts: "permissions", "members", or "permissions,members".
   * Also accepts ?expand=permissions&expand=members.
   */
  @ApiPropertyOptional({
    description:
      'Relations to expand. Use "permissions", "members", or "permissions,members". ' +
      'You can also repeat the param (?expand=permissions&expand=members).',
    oneOf: [
      {
        type: 'string',
        enum: ['permissions', 'members', 'permissions,members'],
      },
      {
        type: 'array',
        items: { type: 'string', enum: ['permissions', 'members'] },
        example: ['permissions', 'members'],
      },
    ],
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => {
    // Normalize:
    // - if array (expand=permissions&expand=members) -> join with commas
    // - if string -> trim/lowercase
    if (Array.isArray(value)) {
      const cleaned = value
        .map((v) => String(v).toLowerCase().trim())
        .filter(Boolean);
      // de-duplicate and keep only allowed tokens
      const allowed = new Set(['permissions', 'members']);
      const unique = Array.from(new Set(cleaned.filter((v) => allowed.has(v))));
      return unique.join(',');
    }
    if (typeof value === 'string') {
      return value
        .toLowerCase()
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v === 'permissions' || v === 'members')
        .join(',');
    }
    return undefined;
  })
  expand?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}
