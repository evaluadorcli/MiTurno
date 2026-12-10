import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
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
  findAll(
    @Query() query: SpecialtiesQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.specialtiesService.findAll(query, actor);
  }
}
