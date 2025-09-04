import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateStaffPermissionDto {
  @IsString()
  @Matches(/^[a-z]+:[a-z]+$/, {
    message: 'key must be "category:action" in lowercase',
  })
  @MaxLength(100)
  key!: string;

  @ApiProperty({
    example: 'tenant',
    description: 'Category for the permission',
  })
  @IsString()
  @Length(2, 60)
  category!: string;

  @ApiProperty({ example: 'View tenants', description: 'Display name' })
  @IsString()
  @Length(2, 60)
  displayName!: string;

  @ApiPropertyOptional({ example: 'Read-only access to tenant records' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isSystem?: boolean; // defaults true at entity level
}
