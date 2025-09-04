import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateStaffPermissionDto {
  @ApiProperty({
    example: 'tenant:view',
    description: 'Unique key for the permission (format category:action)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z]+:[a-z]+$/, {
    message: 'key must be "category:action" in lowercase',
  })
  @MaxLength(100)
  key?: string;

  @ApiProperty({
    example: 'tenant',
    description: 'Permission category',
  })
  @IsOptional()
  @IsString()
  @Length(2, 60)
  category?: string;

  @ApiProperty({
    example: 'View tenants',
    description: 'Human-readable display name',
  })
  @IsOptional()
  @IsString()
  @Length(2, 60)
  displayName?: string;

  @ApiProperty({
    example: 'Read-only access to tenant records',
    description: 'Optional description of the permission',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    example: true,
    description: 'Mark as system-level permission (cannot be modified if true)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isSystem?: boolean;
}
