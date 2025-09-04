import {
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  ArrayUnique,
} from 'class-validator';

export class CreateStaffDto {
  @IsString()
  @Length(2, 60)
  firstName!: string;

  @IsString()
  @Length(2, 60)
  lastName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @Length(8, 200)
  password!: string;

  /** Optional role slugs; defaults to ['staff'] if omitted/empty */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roleSlugs?: string[];
}
