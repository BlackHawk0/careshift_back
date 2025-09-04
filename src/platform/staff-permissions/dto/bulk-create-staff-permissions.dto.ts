import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { CreateStaffPermissionDto } from './create-staff-permission.dto';

export class BulkCreateStaffPermissionsDto {
  @ApiProperty({ type: [CreateStaffPermissionDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => CreateStaffPermissionDto)
  permissions!: CreateStaffPermissionDto[];
}
