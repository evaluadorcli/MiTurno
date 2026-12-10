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
import { CreatePatientDto } from './dto/create-patient.dto';
import { PatientsQueryDto } from './dto/patients-query.dto';
import { UpdateMyPatientDto } from './dto/update-my-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

const patientSelect = {
  id: true,
  firstName: true,
  middleName: true,
  lastName: true,
  secondLastName: true,
  nationalId: true,
  birthDate: true,
  sex: true,
  phone: true,
  email: true,
  address: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PatientSelect;

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMine(userId: string) {
    const links = await this.prisma.userPatient.findMany({
      where: { userId },
      select: { patient: { select: patientSelect } },
      orderBy: { createdAt: 'asc' },
    });

    if (links.length === 0) {
      throw new ForbiddenException({
        code: 'PATIENT_PROFILE_NOT_FOUND',
        message: 'La cuenta no está vinculada a un registro de paciente',
      });
    }

    return links.map((link) => link.patient);
  }

  async updateMine(
    userId: string,
    patientId: string,
    dto: UpdateMyPatientDto,
  ) {
    const link = await this.prisma.userPatient.findFirst({
      where: { userId, patientId },
      select: { id: true },
    });

    if (!link) {
      throw new ForbiddenException({
        code: 'PATIENT_PROFILE_NOT_FOUND',
        message: 'El paciente no está vinculado a la cuenta',
      });
    }

    return this.update(patientId, dto);
  }

  async findAll(query: PatientsQueryDto, actor?: AuthenticatedUser) {
    const where: Prisma.PatientWhereInput = {
      isActive: query.isActive === undefined ? true : query.isActive === 'true',
    };

    if (query.scope === 'attended') {
      if (actor?.hospitalId) {
        where.appointments = { some: { hospitalId: actor.hospitalId } };
      } else if (actor?.role !== RoleName.SUPER_ADMIN) {
        throw new ForbiddenException({
          code: 'PATIENT_HOSPITAL_REQUIRED',
          message: 'La cuenta no tiene una institución asignada',
        });
      } else {
        where.appointments = { some: {} };
      }
    }

    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { middleName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { secondLastName: { contains: search, mode: 'insensitive' } },
        { nationalId: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.patient.findMany({
        where,
        select: patientSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      }),
      this.prisma.patient.count({ where }),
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

  async findOne(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      select: patientSelect,
    });

    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'Paciente no encontrado',
      });
    }

    return patient;
  }

  async create(dto: CreatePatientDto) {
    const firstName = this.requireName(dto.firstName, 'nombre');
    const lastName = this.requireName(dto.lastName, 'apellido');
    const nationalId = this.normalizeOptional(dto.nationalId);

    if (nationalId) {
      await this.assertNationalIdAvailable(nationalId);
    }

    return this.prisma.patient.create({
      data: {
        firstName,
        middleName: this.normalizeOptional(dto.middleName),
        lastName,
        secondLastName: this.normalizeOptional(dto.secondLastName),
        nationalId,
        birthDate: this.parseBirthDate(dto.birthDate),
        sex: this.normalizeOptional(dto.sex),
        phone: this.normalizeOptional(dto.phone),
        email: this.normalizeEmail(dto.email),
        address: this.normalizeOptional(dto.address),
      },
      select: patientSelect,
    });
  }

  async update(id: string, dto: UpdatePatientDto) {
    await this.findOne(id);

    const data: Prisma.PatientUpdateInput = {};

    if (dto.firstName !== undefined) {
      data.firstName = this.requireName(dto.firstName, 'nombre');
    }
    if (dto.middleName !== undefined) {
      data.middleName = this.normalizeOptional(dto.middleName);
    }
    if (dto.lastName !== undefined) {
      data.lastName = this.requireName(dto.lastName, 'apellido');
    }
    if (dto.secondLastName !== undefined) {
      data.secondLastName = this.normalizeOptional(dto.secondLastName);
    }
    if (dto.nationalId !== undefined) {
      const nationalId = this.normalizeOptional(dto.nationalId);
      if (nationalId) {
        await this.assertNationalIdAvailable(nationalId, id);
      }
      data.nationalId = nationalId;
    }
    if (dto.birthDate !== undefined) {
      data.birthDate = this.parseBirthDate(dto.birthDate);
    }
    if (dto.sex !== undefined) {
      data.sex = this.normalizeOptional(dto.sex);
    }
    if (dto.phone !== undefined) {
      data.phone = this.normalizeOptional(dto.phone);
    }
    if (dto.email !== undefined) {
      data.email = this.normalizeEmail(dto.email);
    }
    if (dto.address !== undefined) {
      data.address = this.normalizeOptional(dto.address);
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    return this.prisma.patient.update({
      where: { id },
      data,
      select: patientSelect,
    });
  }

  async deactivate(id: string) {
    await this.findOne(id);

    return this.prisma.patient.update({
      where: { id },
      data: { isActive: false },
      select: patientSelect,
    });
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.findOne(id);

    const appointmentCount = await this.prisma.appointment.count({
      where: { patientId: id },
    });

    if (appointmentCount > 0) {
      throw new ConflictException({
        code: 'PATIENT_HAS_APPOINTMENTS',
        message: 'El paciente tiene citas registradas; desactívelo en lugar de eliminarlo',
      });
    }

    await this.prisma.$transaction([
      this.prisma.userPatient.deleteMany({ where: { patientId: id } }),
      this.prisma.patient.delete({ where: { id } }),
    ]);

    return { id };
  }

  private async assertNationalIdAvailable(
    nationalId: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate = await this.prisma.patient.findFirst({
      where: {
        nationalId,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException({
        code: 'PATIENT_ALREADY_EXISTS',
        message: 'Ya existe un paciente con el documento indicado',
      });
    }
  }

  private requireName(value: string, field: string): string {
    const normalized = value.trim();
    if (!normalized) {
      throw new BadRequestException({
        code: 'PATIENT_INVALID_NAME',
        message: `El ${field} del paciente es obligatorio`,
      });
    }
    return normalized;
  }

  private normalizeOptional(value?: string | null): string | null {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private normalizeEmail(value?: string | null): string | null {
    const normalized = value?.trim().toLowerCase();
    return normalized ? normalized : null;
  }

  private parseBirthDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }
}
