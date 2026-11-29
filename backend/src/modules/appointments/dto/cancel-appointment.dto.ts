import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelAppointmentDto {
  @ApiPropertyOptional({ example: 'Ya no podré asistir a la consulta' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  cancellationReason?: string;
}
