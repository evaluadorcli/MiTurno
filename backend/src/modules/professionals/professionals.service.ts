import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateProfessionalDto } from './dto/create-professional.dto';
import { ProfessionalsQueryDto } from './dto/professionals-query.dto';
import { UpdateProfessionalDto } from './dto/update-professional.dto';

const professionalSelect = {
  id: true,
  firstName: true,
  lastName: true,
  licenseNumber: true,
  isActive: true,
  specialty: { select: { id: true, name: true } },
  user: { select: { id: true, username: true, email: true, isActive: true } },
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

  async create(dto: CreateProfessionalDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveHospitalId(actor, dto.hospitalId);

    const [role, hospital, specialty] = await Promise.all([
      this.prisma.role.findUnique({ where: { name: RoleName.DOCTOR }, select: { id: true } }),
      this.prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { id: true, isActive: true },
      }),
      this.prisma.specialty.findUnique({
        where: { id: dto.specialtyId },
        select: { id: true, isActive: true },
      }),
    ]);

    if (!role) {
      throw new BadRequestException({
        code: 'ROLE_NOT_FOUND',
        message: 'El rol de médico no está configurado',
      });
    }
    if (!hospital || !hospital.isActive) {
      throw new BadRequestException({
        code: 'HOSPITAL_NOT_FOUND',
        message: 'La institución indicada no existe o está inactiva',
      });
    }
    if (!specialty || !specialty.isActive) {
      throw new BadRequestException({
        code: 'SPECIALTY_NOT_FOUND',
        message: 'La especialidad indicada no existe o está inactiva',
      });
    }

    const duplicate = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: dto.username },
          ...(dto.email ? [{ email: dto.email }] : []),
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'USER_ALREADY_EXISTS',
        message: 'El nombre de usuario o correo ya está registrado',
      });
    }

    const licenseDuplicate = await this.prisma.professional.findUnique({
      where: { licenseNumber: dto.licenseNumber },
      select: { id: true },
    });
    if (licenseDuplicate) {
      throw new ConflictException({
        code: 'PROFESSIONAL_LICENSE_ALREADY_EXISTS',
        message: 'Ya existe un profesional con esa licencia',
      });
    }

    const passwordHash = await argon2.hash(dto.password);
    const isActive = dto.isActive ?? true;

    try {
      const created = await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            username: dto.username.trim(),
            email: dto.email?.trim().toLowerCase() ?? null,
            passwordHash,
            roleId: role.id,
            hospitalId,
            isActive,
          },
          select: { id: true },
        });

        const professional = await transaction.professional.create({
          data: {
            userId: user.id,
            specialtyId: dto.specialtyId,
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            licenseNumber: dto.licenseNumber.trim(),
            isActive,
          },
          select: { id: true },
        });

        await transaction.professionalHospital.create({
          data: {
            professionalId: professional.id,
            hospitalId,
            isActive: true,
          },
        });

        return professional;
      });

      return this.findOne(created.id, actor);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'PROFESSIONAL_ALREADY_EXISTS',
          message: 'El usuario, correo o licencia ya está registrado',
        });
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateProfessionalDto, actor: AuthenticatedUser) {
    const current = await this.prisma.professional.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: { id: true, userId: true, licenseNumber: true },
    });

    if (!current) {
      throw new NotFoundException({
        code: 'PROFESSIONAL_NOT_FOUND',
        message: 'Profesional no encontrado',
      });
    }

    if (dto.specialtyId) {
      const specialty = await this.prisma.specialty.findUnique({
        where: { id: dto.specialtyId },
        select: { id: true, isActive: true },
      });
      if (!specialty || !specialty.isActive) {
        throw new BadRequestException({
          code: 'SPECIALTY_NOT_FOUND',
          message: 'La especialidad indicada no existe o está inactiva',
        });
      }
    }

    if (dto.licenseNumber && dto.licenseNumber !== current.licenseNumber) {
      const duplicate = await this.prisma.professional.findFirst({
        where: { licenseNumber: dto.licenseNumber, id: { not: id } },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          code: 'PROFESSIONAL_LICENSE_ALREADY_EXISTS',
          message: 'Ya existe un profesional con esa licencia',
        });
      }
    }

    const data: Prisma.ProfessionalUpdateInput = {};

    if (dto.firstName !== undefined) {
      data.firstName = dto.firstName.trim();
    }
    if (dto.lastName !== undefined) {
      data.lastName = dto.lastName.trim();
    }
    if (dto.licenseNumber !== undefined) {
      data.licenseNumber = dto.licenseNumber.trim();
    }
    if (dto.specialtyId !== undefined) {
      data.specialty = { connect: { id: dto.specialtyId } };
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    try {
      await this.prisma.$transaction(async (transaction) => {
        await transaction.professional.update({ where: { id }, data });

        if (dto.isActive !== undefined) {
          await transaction.user.update({
            where: { id: current.userId },
            data: { isActive: dto.isActive },
          });
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'PROFESSIONAL_LICENSE_ALREADY_EXISTS',
          message: 'Ya existe un profesional con esa licencia',
        });
      }
      throw error;
    }

    return this.findOne(id, actor);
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

  private resolveHospitalId(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): string {
    if (actor.role === RoleName.SUPER_ADMIN) {
      if (!requestedHospitalId) {
        throw new BadRequestException({
          code: 'HOSPITAL_REQUIRED',
          message: 'Debe indicar la institución del profesional',
        });
      }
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
        message: 'No puede administrar profesionales de otra institución',
      });
    }

    return actor.hospitalId;
  }
}
