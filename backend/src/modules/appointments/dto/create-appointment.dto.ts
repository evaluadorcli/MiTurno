import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { AppointmentStatus } from '../../../common/enums/appointment-status.enum';

const CREATABLE_STATUSES = [
  AppointmentStatus.PENDING,
  AppointmentStatus.SCHEDULED,
  AppointmentStatus.CONFIRMED,
];

export class CreateAppointmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  patientId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  professionalId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @ApiProperty({ example: '2026-12-01T15:00:00.000Z', format: 'date-time' })
  @IsDateString()
  startsAt: string;

  @ApiProperty({ example: '2026-12-01T15:30:00.000Z', format: 'date-time' })
  @IsDateString()
  endsAt: string;

  @ApiPropertyOptional({ enum: CREATABLE_STATUSES })
  @IsOptional()
  @IsIn(CREATABLE_STATUSES)
  status?: AppointmentStatus;

  @ApiPropertyOptional({ example: 'Control de presión arterial' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
