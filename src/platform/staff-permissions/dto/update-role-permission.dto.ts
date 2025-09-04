import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, ArrayUnique, IsArray, Matches } from 'class-validator';

export class UpdateRolePermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['tenant:view', 'tenant:manage'],
    description: 'Permission keys to apply to the role',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @Matches(/^[a-z]+:[a-z]+$/, { each: true })
  permKeys!: string[];
}
