import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsUUID,
  Matches,
} from 'class-validator';

export class AvailabilityProfessionalsQueryDto {
  @ApiProperty({ format: 'uuid', description: 'Clínica u hospital seleccionado' })
  @IsUUID()
  hospitalId: string;
}

export class AvailabilitySlotsQueryDto {
  @ApiProperty({ format: 'uuid', description: 'Clínica u hospital seleccionado' })
  @IsUUID()
  hospitalId: string;

  @ApiProperty({ format: 'uuid', description: 'Profesional seleccionado' })
  @IsUUID()
  professionalId: string;

  @ApiProperty({
    example: '2026-12-01',
    description: 'Fecha local de Nicaragua en formato YYYY-MM-DD',
  })
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener el formato YYYY-MM-DD',
  })
  date: string;
}

export class AvailabilityQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  professionalId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @ApiProperty({ example: '2026-12-01', format: 'date' })
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;
}
