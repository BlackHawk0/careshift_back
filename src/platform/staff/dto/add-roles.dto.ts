import { ArrayNotEmpty, ArrayUnique, IsArray, IsString } from 'class-validator';

export class AddRolesDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  roleSlugs!: string[];
}
