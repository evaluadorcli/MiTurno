import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ProfessionalsQueryDto } from './dto/professionals-query.dto';

const professionalSelect = {
  id: true,
  firstName: true,
  lastName: true,
  licenseNumber: true,
  isActive: true,
  specialty: { select: { id: true, name: true } },
  user: { select: { id: true, username: true, email: true } },
} satisfies Prisma.ProfessionalSelect;

@Injectable()
export class ProfessionalsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ProfessionalsQueryDto, actor: AuthenticatedUser) {
    const where: Prisma.ProfessionalWhereInput = {
      ...this.buildScopeFilter(actor, query.hospitalId),
      isActive: query.isActive === undefined ? true : query.isActive === 'true',
    };

    if (query.specialtyId) {
      where.specialtyId = query.specialtyId;
    }

    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { licenseNumber: { contains: search, mode: 'insensitive' } },
        { user: { username: { contains: search, mode: 'insensitive' } } },
        { specialty: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.professional.findMany({
        where,
        select: professionalSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      }),
      this.prisma.professional.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(id: string, actor: AuthenticatedUser) {
    const professional = await this.prisma.professional.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: professionalSelect,
    });

    if (!professional) {
      throw new NotFoundException({
        code: 'PROFESSIONAL_NOT_FOUND',
        message: 'Profesional no encontrado',
      });
    }

    return professional;
  }

  private buildScopeFilter(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): Prisma.ProfessionalWhereInput {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return requestedHospitalId
        ? {
            professionalHospitals: {
              some: { hospitalId: requestedHospitalId, isActive: true },
            },
          }
        : {};
    }

    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario no tiene institución asignada',
      });
    }

    if (requestedHospitalId && requestedHospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede consultar profesionales de otra institución',
      });
    }

    return {
      professionalHospitals: {
        some: { hospitalId: actor.hospitalId, isActive: true },
      },
    };
  }
}
