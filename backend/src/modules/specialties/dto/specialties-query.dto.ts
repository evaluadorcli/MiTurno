import { IsBooleanString, IsOptional } from 'class-validator';

export class SpecialtiesQueryDto {
  @IsOptional()
  @IsBooleanString()
  isActive?: string;
}
