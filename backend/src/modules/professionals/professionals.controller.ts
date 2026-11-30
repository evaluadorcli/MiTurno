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
import { ProfessionalsQueryDto } from './dto/professionals-query.dto';
import { ProfessionalsService } from './professionals.service';

@ApiTags('professionals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  RoleName.SUPER_ADMIN,
  RoleName.INSTITUTION_ADMIN,
  RoleName.RECEPTIONIST,
  RoleName.DOCTOR,
)
@Controller('professionals')
export class ProfessionalsController {
  constructor(private readonly professionalsService: ProfessionalsService) {}

  @Get()
  @ResponseMessage('Profesionales obtenidos correctamente')
  findAll(
    @Query() query: ProfessionalsQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.professionalsService.findAll(query, actor);
  }

  @Get(':id')
  @ResponseMessage('Profesional obtenido correctamente')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.professionalsService.findOne(id, actor);
  }
}
