// dto/assign-perms.dto.ts
import { ArrayNotEmpty, ArrayUnique, IsArray, Matches } from 'class-validator';
export class AssignPermsDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @Matches(/^[a-z]+:[a-z]+$/, { each: true })
  permKeys!: string[];
}
