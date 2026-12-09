import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { UpdateHospitalDto } from './dto/update-hospital.dto';

const hospitalSelect = {
  id: true,
  name: true,
  code: true,
  address: true,
  phone: true,
  email: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.HospitalSelect;

@Injectable()
export class HospitalsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.hospital.findMany({
      select: hospitalSelect,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string, actor: AuthenticatedUser) {
    this.assertScope(actor, id);

    const hospital = await this.prisma.hospital.findUnique({
      where: { id },
      select: hospitalSelect,
    });

    if (!hospital) {
      throw new NotFoundException({
        code: 'HOSPITAL_NOT_FOUND',
        message: 'Institución no encontrada',
      });
    }

    return hospital;
  }

  async update(id: string, dto: UpdateHospitalDto, actor: AuthenticatedUser) {
    this.assertScope(actor, id);

    const current = await this.prisma.hospital.findUnique({
      where: { id },
      select: { id: true, code: true },
    });

    if (!current) {
      throw new NotFoundException({
        code: 'HOSPITAL_NOT_FOUND',
        message: 'Institución no encontrada',
      });
    }

    if (dto.code && dto.code !== current.code) {
      if (actor.role !== RoleName.SUPER_ADMIN) {
        throw new ForbiddenException({
          code: 'HOSPITAL_CODE_FORBIDDEN',
          message: 'Solo el administrador general puede modificar el código',
        });
      }

      const duplicate = await this.prisma.hospital.findFirst({
        where: { code: dto.code, id: { not: id } },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException({
          code: 'HOSPITAL_CODE_ALREADY_EXISTS',
          message: 'Ya existe una institución con ese código',
        });
      }
    }

    const data: Prisma.HospitalUpdateInput = {};

    if (dto.name !== undefined) {
      data.name = this.requireText(dto.name, 'nombre');
    }
    if (dto.code !== undefined) {
      data.code = this.requireText(dto.code, 'código');
    }
    if (dto.address !== undefined) {
      data.address = this.requireText(dto.address, 'dirección');
    }
    if (dto.phone !== undefined) {
      data.phone = this.normalizeOptional(dto.phone);
    }
    if (dto.email !== undefined) {
      data.email = this.normalizeOptional(dto.email)?.toLowerCase() ?? null;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    const updated = await this.prisma.hospital.update({
      where: { id },
      data,
      select: hospitalSelect,
    });

    await this.prisma.auditLog.create({
      data: {
        userId: actor.id,
        action: 'HOSPITAL_UPDATE',
        entityType: 'HOSPITAL',
        entityId: id,
        metadata: { fields: Object.keys(data) },
      },
    });

    return updated;
  }

  private assertScope(actor: AuthenticatedUser, hospitalId: string): void {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return;
    }

    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario no tiene institución asignada',
      });
    }

    if (hospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede administrar otra institución',
      });
    }
  }

  private requireText(value: string, field: string): string {
    const normalized = value.trim();
    if (!normalized) {
      throw new BadRequestException({
        code: 'HOSPITAL_INVALID_FIELD',
        message: `El ${field} de la institución es obligatorio`,
      });
    }
    return normalized;
  }

  private normalizeOptional(value: string): string | null {
    const normalized = value.trim();
    return normalized ? normalized : null;
  }
}
