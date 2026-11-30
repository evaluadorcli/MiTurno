import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateScheduleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  professionalId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 7 })
  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek: number;

  @ApiProperty({ example: '08:00' })
  @IsString()
  @Matches(TIME_PATTERN, { message: 'startTime debe tener el formato HH:mm' })
  startTime: string;

  @ApiProperty({ example: '12:00' })
  @IsString()
  @Matches(TIME_PATTERN, { message: 'endTime debe tener el formato HH:mm' })
  endTime: string;

  @ApiProperty({ example: 30, minimum: 1, maximum: 480 })
  @IsInt()
  @Min(1)
  @Max(480)
  slotDurationMinutes: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
