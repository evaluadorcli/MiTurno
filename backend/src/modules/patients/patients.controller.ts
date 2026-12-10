import {
  Body,
  Controller,
  Delete,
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
import { CreatePatientDto } from './dto/create-patient.dto';
import { PatientsQueryDto } from './dto/patients-query.dto';
import { UpdateMyPatientDto } from './dto/update-my-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientsService } from './patients.service';

@ApiTags('patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('me')
  @Roles(RoleName.PATIENT)
  @ResponseMessage('Paciente obtenido correctamente')
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.patientsService.findMine(user.id);
  }

  @Patch('me/:id')
  @Roles(RoleName.PATIENT)
  @ResponseMessage('Perfil de paciente actualizado correctamente')
  updateMine(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMyPatientDto,
  ) {
    return this.patientsService.updateMine(user.id, id, dto);
  }

  @Post()
  @Roles(RoleName.SUPER_ADMIN, RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST)
  @ResponseMessage('Paciente registrado correctamente')
  create(@Body() dto: CreatePatientDto) {
    return this.patientsService.create(dto);
  }

  @Get()
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.INSTITUTION_ADMIN,
    RoleName.RECEPTIONIST,
    RoleName.DOCTOR,
  )
  @ResponseMessage('Pacientes obtenidos correctamente')
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PatientsQueryDto,
  ) {
    return this.patientsService.findAll(query, user);
  }

  @Get(':id')
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.INSTITUTION_ADMIN,
    RoleName.RECEPTIONIST,
    RoleName.DOCTOR,
  )
  @ResponseMessage('Paciente obtenido correctamente')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.patientsService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleName.SUPER_ADMIN)
  @ResponseMessage('Paciente actualizado correctamente')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePatientDto,
  ) {
    return this.patientsService.update(id, dto);
  }

  @Delete(':id/hard')
  @Roles(RoleName.SUPER_ADMIN)
  @ResponseMessage('Paciente eliminado correctamente')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.patientsService.remove(id);
  }

  @Delete(':id')
  @Roles(RoleName.SUPER_ADMIN)
  @ResponseMessage('Paciente desactivado correctamente')
  deactivate(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.patientsService.deactivate(id);
  }
}
