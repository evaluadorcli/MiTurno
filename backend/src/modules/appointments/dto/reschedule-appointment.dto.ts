import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-12-01T15:30:00.000Z', format: 'date-time' })
  @IsDateString()
  startsAt: string;

  @ApiProperty({ example: '2026-12-01T16:00:00.000Z', format: 'date-time' })
  @IsDateString()
  endsAt: string;
}
