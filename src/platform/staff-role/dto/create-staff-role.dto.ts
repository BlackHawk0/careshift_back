import { IsString, Length, IsOptional, MaxLength } from 'class-validator';

export class CreateStaffRoleDto {
  @IsString()
  @Length(2, 60)
  name!: string;

  @IsString()
  @Length(2, 60)
  slug!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
