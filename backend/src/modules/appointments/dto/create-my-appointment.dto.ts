import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateMyAppointmentDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Paciente vinculado a la cuenta del usuario',
  })
  @IsUUID()
  patientId: string;

  @ApiProperty({ format: 'uuid', description: 'Clínica u hospital seleccionado' })
  @IsUUID()
  hospitalId: string;

  @ApiProperty({ format: 'uuid', description: 'Profesional seleccionado' })
  @IsUUID()
  professionalId: string;

  @ApiProperty({
    example: '2026-12-01T15:00:00.000Z',
    format: 'date-time',
    description: 'Inicio del turno en ISO 8601',
  })
  @IsDateString()
  startsAt: string;

  @ApiPropertyOptional({ example: 'Dolor de cabeza recurrente' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
