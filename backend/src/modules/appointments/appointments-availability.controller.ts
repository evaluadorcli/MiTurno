import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AppointmentsService } from './appointments.service';
import {
  AvailabilityProfessionalsQueryDto,
  AvailabilitySlotsQueryDto,
} from './dto/availability-query.dto';

@ApiTags('appointments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.PATIENT)
@Controller('appointments/availability')
export class AppointmentsAvailabilityController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('hospitals')
  @ResponseMessage('Clínicas disponibles obtenidas correctamente')
  hospitals() {
    return this.appointmentsService.findAvailabilityHospitals();
  }

  @Get('professionals')
  @ResponseMessage('Profesionales disponibles obtenidos correctamente')
  professionals(@Query() query: AvailabilityProfessionalsQueryDto) {
    return this.appointmentsService.findAvailabilityProfessionals(query.hospitalId);
  }

  @Get('slots')
  @ResponseMessage('Horarios disponibles obtenidos correctamente')
  slots(@Query() query: AvailabilitySlotsQueryDto) {
    return this.appointmentsService.findAvailabilitySlots(query);
  }
}
