import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { CreateMyAppointmentDto } from './dto/create-my-appointment.dto';
import { MyAppointmentsQueryDto } from './dto/my-appointments-query.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';

@ApiTags('appointments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.PATIENT)
@Controller('appointments/me')
export class MyAppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @ResponseMessage('Cita agendada correctamente')
  create(
    @Body() dto: CreateMyAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.createMine(user.id, dto);
  }

  @Get()
  @ResponseMessage('Citas obtenidas correctamente')
  findMine(
    @Query() query: MyAppointmentsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.findMine(user.id, query);
  }

  @Get(':id')
  @ResponseMessage('Cita obtenida correctamente')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.findMineOne(user.id, id);
  }

  @Post(':id/cancel')
  @ResponseMessage('Cita cancelada correctamente')
  cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CancelAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.cancelMine(user.id, id, dto);
  }

  @Post(':id/reschedule')
  @ResponseMessage('Cita reprogramada correctamente')
  reschedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RescheduleAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.rescheduleMine(user.id, id, dto);
  }

  @Post(':id/notify-reschedule')
  @ResponseMessage('Aviso de reagendamiento registrado correctamente')
  notifyReschedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.appointmentsService.notifyRescheduleMine(user.id, id);
  }
}
