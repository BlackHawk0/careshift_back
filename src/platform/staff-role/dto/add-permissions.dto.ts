import { ArrayNotEmpty, IsArray, IsString, Length } from 'class-validator';

export class AddPermissionsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @Length(3, 120, { each: true })
  permKeys!: string[];
}
