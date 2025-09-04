import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateInvitationDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  roleSlug?: string;
}
