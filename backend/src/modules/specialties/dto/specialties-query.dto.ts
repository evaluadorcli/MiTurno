import { IsBooleanString, IsOptional, IsUUID } from 'class-validator';

export class SpecialtiesQueryDto {
  @IsOptional()
  @IsBooleanString()
  isActive?: string;

  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @IsOptional()
  @IsBooleanString()
  catalog?: string;
}
