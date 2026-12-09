import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SpecialtiesQueryDto } from './dto/specialties-query.dto';
import { SpecialtiesService } from './specialties.service';

@ApiTags('specialties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  RoleName.SUPER_ADMIN,
  RoleName.INSTITUTION_ADMIN,
  RoleName.RECEPTIONIST,
  RoleName.DOCTOR,
)
@Controller('specialties')
export class SpecialtiesController {
  constructor(private readonly specialtiesService: SpecialtiesService) {}

  @Get()
  @ResponseMessage('Especialidades obtenidas correctamente')
  findAll(@Query() query: SpecialtiesQueryDto) {
    return this.specialtiesService.findAll(query);
  }
}
