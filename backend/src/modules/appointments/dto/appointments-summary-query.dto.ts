import { IsDateString, IsOptional } from 'class-validator';

export class AppointmentsSummaryQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
