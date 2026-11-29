import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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

  @Get()
  @ResponseMessage('Citas obtenidas correctamente')
  findAll(
    @Query() query: AppointmentsQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.findAll(query, actor);
  }

  @Get(':id')
  @ResponseMessage('Cita obtenida correctamente')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.appointmentsService.findOne(id, actor);
  }
}
