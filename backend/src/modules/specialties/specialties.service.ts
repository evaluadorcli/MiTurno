import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateSpecialtyDto } from './dto/create-specialty.dto';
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
    const catalog = query.catalog === 'true';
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
        where: catalog ? where : { ...where, ...hospitalSpecialtyFilter },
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

  async create(dto: CreateSpecialtyDto, actor: AuthenticatedUser) {
    const name = dto.name.trim().replace(/\s+/g, ' ');

    if (!name) {
      throw new BadRequestException({
        code: 'SPECIALTY_NAME_REQUIRED',
        message: 'El nombre de la especialidad es obligatorio',
      });
    }

    const duplicate = await this.prisma.specialty.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException({
        code: 'SPECIALTY_ALREADY_EXISTS',
        message: 'Ya existe una especialidad con ese nombre',
      });
    }

    try {
      const specialty = await this.prisma.specialty.create({
        data: {
          name,
          description: dto.description?.trim() || null,
        },
        select: specialtyBaseSelect,
      });

      await this.prisma.auditLog.create({
        data: {
          userId: actor.id,
          action: 'SPECIALTY_CREATE',
          entityType: 'SPECIALTY',
          entityId: specialty.id,
          metadata: { name: specialty.name },
        },
      });

      return { ...specialty, professionalCount: 0 };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'SPECIALTY_ALREADY_EXISTS',
          message: 'Ya existe una especialidad con ese nombre',
        });
      }
      throw error;
    }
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
