import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AppointmentsService } from './appointments.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';
import { AppointmentsSummaryQueryDto } from './dto/appointments-summary-query.dto';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@ApiTags('appointments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  RoleName.SUPER_ADMIN,
  RoleName.INSTITUTION_ADMIN,
  RoleName.RECEPTIONIST,
  RoleName.DOCTOR,
)
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('summary')
  @ResponseMessage('Resumen de citas obtenido correctamente')
  summary(
    @Query() query: AppointmentsSummaryQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.summary(query, actor);
  }

  @Get('availability')
  @ResponseMessage('Disponibilidad obtenida correctamente')
  availability(
    @Query() query: AvailabilityQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.availability(query, actor);
  }

  @Get()
  @ResponseMessage('Citas obtenidas correctamente')
  findAll(
    @Query() query: AppointmentsQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.findAll(query, actor);
  }

  @Post()
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Cita creada correctamente')
  create(
    @Body() dto: CreateAppointmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.create(dto, actor);
  }

  @Get(':id')
  @ResponseMessage('Cita obtenida correctamente')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.findOne(id, actor);
  }

  @Patch(':id')
  @ResponseMessage('Cita actualizada correctamente')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAppointmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.updateStatus(id, dto, actor);
  }

  @Post(':id/cancel')
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Cita cancelada correctamente')
  cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CancelAppointmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.cancel(id, dto, actor);
  }

  @Post(':id/reschedule')
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Cita reprogramada correctamente')
  reschedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RescheduleAppointmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.reschedule(id, dto, actor);
  }

  @Post(':id/notify-reschedule')
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Aviso de reagendamiento registrado correctamente')
  notifyReschedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.notifyReschedule(id, actor);
  }
}
