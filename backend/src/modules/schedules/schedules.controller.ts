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
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { SchedulesQueryDto } from './dto/schedules-query.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { SchedulesService } from './schedules.service';

@ApiTags('schedules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('schedules')
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get()
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.INSTITUTION_ADMIN,
    RoleName.RECEPTIONIST,
    RoleName.DOCTOR,
  )
  @ResponseMessage('Horarios obtenidos correctamente')
  findAll(
    @Query() query: SchedulesQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.schedulesService.findAll(query, actor);
  }

  @Get(':id')
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.INSTITUTION_ADMIN,
    RoleName.RECEPTIONIST,
    RoleName.DOCTOR,
  )
  @ResponseMessage('Horario obtenido correctamente')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.schedulesService.findOne(id, actor);
  }

  @Post()
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Horario creado correctamente')
  create(
    @Body() dto: CreateScheduleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.schedulesService.create(dto, actor);
  }

  @Patch(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Horario actualizado correctamente')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateScheduleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.schedulesService.update(id, dto, actor);
  }
}
