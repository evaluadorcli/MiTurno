import { PartialType } from '@nestjs/swagger';
import { CreatePatientDto } from './create-patient.dto';

export class UpdateMyPatientDto extends PartialType(CreatePatientDto) {}
