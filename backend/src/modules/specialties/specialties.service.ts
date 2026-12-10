import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { SpecialtiesQueryDto } from './dto/specialties-query.dto';

const specialtyBaseSelect = {
  id: true,
  name: true,
  description: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.SpecialtySelect;

const specialtySelect = {
  ...specialtyBaseSelect,
  _count: { select: { professionals: true } },
} satisfies Prisma.SpecialtySelect;

@Injectable()
export class SpecialtiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: SpecialtiesQueryDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveHospitalScope(actor, query.hospitalId);
    const where: Prisma.SpecialtyWhereInput = {};

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    if (!hospitalId) {
      const items = await this.prisma.specialty.findMany({
        where,
        select: specialtySelect,
        orderBy: { name: 'asc' },
      });

      return items.map(({ _count, ...specialty }) => ({
        ...specialty,
        professionalCount: _count.professionals,
      }));
    }

    const hospitalSpecialtyFilter: Prisma.SpecialtyWhereInput = {
      professionals: {
        some: {
          professionalHospitals: {
            some: { hospitalId, isActive: true },
          },
        },
      },
    };

    const [items, counts] = await this.prisma.$transaction([
      this.prisma.specialty.findMany({
        where: { ...where, ...hospitalSpecialtyFilter },
        select: specialtyBaseSelect,
        orderBy: { name: 'asc' },
      }),
      this.prisma.professional.groupBy({
        by: ['specialtyId'],
        where: {
          professionalHospitals: {
            some: { hospitalId, isActive: true },
          },
        },
        _count: true,
        orderBy: { specialtyId: 'asc' },
      }),
    ]);

    const countsBySpecialty = new Map(
      counts.map((entry) => [entry.specialtyId, entry._count]),
    );

    return items.map((specialty) => ({
      ...specialty,
      professionalCount: countsBySpecialty.get(specialty.id) ?? 0,
    }));
  }

  private resolveHospitalScope(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): string | undefined {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return requestedHospitalId;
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
        message: 'No puede consultar especialidades de otra institución',
      });
    }

    return actor.hospitalId;
  }
}
