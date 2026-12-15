import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateSpecialtyDto {
  @ApiProperty({ example: 'Cardiología' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Especialidad del corazón y sistema circulatorio.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
