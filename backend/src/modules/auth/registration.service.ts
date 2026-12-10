import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { RoleName } from '../../common/enums/role.enum';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuthService } from './auth.service';
import { RegisterClinicDto } from './dto/register-clinic.dto';
import { RegisterPatientDto } from './dto/register-patient.dto';

type RegistrationClient = Prisma.TransactionClient;

@Injectable()
export class RegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async registerPatient(dto: RegisterPatientDto) {
    const email = this.normalizeEmail(dto.email);
    if (!dto.username?.trim() && !email) {
      throw new BadRequestException({
        code: 'REGISTRATION_IDENTIFIER_REQUIRED',
        message: 'Ingresa un usuario o un correo electrónico para crear la cuenta',
      });
    }

    const passwordHash = await argon2.hash(dto.password);
    const birthDate = this.parseBirthDate(dto.birthDate);
    const nationalId = this.normalizeOptional(dto.nationalId);
    const firstName = this.requireName(dto.firstName, 'nombre');
    const lastName = this.requireName(dto.lastName, 'apellido');

    let created: { userId: string; username: string; patientId: string };

    try {
      created = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({
          where: { name: RoleName.PATIENT },
          select: { id: true },
        });
        if (!role) {
          throw new BadRequestException({
            code: 'ROLE_NOT_FOUND',
            message: 'El rol de paciente no está configurado',
          });
        }

        const username = await this.resolveUsername(tx, dto.username, email);
        await this.assertEmailAvailable(tx, email);

        if (nationalId) {
          const duplicate = await tx.patient.findFirst({
            where: { nationalId },
            select: { id: true },
          });
          if (duplicate) {
            throw new ConflictException({
              code: 'PATIENT_ALREADY_EXISTS',
              message: 'Ya existe un paciente con el documento indicado',
            });
          }
        }

        const user = await tx.user.create({
          data: {
            username,
            email,
            passwordHash,
            roleId: role.id,
            hospitalId: null,
          },
          select: { id: true, username: true },
        });

        const patient = await tx.patient.create({
          data: {
            firstName,
            middleName: this.normalizeOptional(dto.middleName),
            lastName,
            secondLastName: this.normalizeOptional(dto.secondLastName),
            nationalId,
            birthDate,
            sex: this.normalizeOptional(dto.sex),
            phone: this.normalizeOptional(dto.phone),
            email,
            address: this.normalizeOptional(dto.address),
          },
          select: { id: true },
        });

        await tx.userPatient.create({
          data: { userId: user.id, patientId: patient.id },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: 'PATIENT_SELF_REGISTER',
            entityType: 'PATIENT',
            entityId: patient.id,
            metadata: { username: user.username },
          },
        });

        return { userId: user.id, username: user.username, patientId: patient.id };
      });
    } catch (error) {
      this.rethrowRegistrationConflict(error);
    }

    return this.authService.login({
      identifier: created.username,
      password: dto.password,
    });
  }

  async registerClinic(dto: RegisterClinicDto) {
    const email = this.normalizeEmail(dto.email);
    const adminEmail = this.normalizeEmail(dto.adminEmail) ?? email;
    if (!dto.adminUsername?.trim() && !adminEmail) {
      throw new BadRequestException({
        code: 'REGISTRATION_IDENTIFIER_REQUIRED',
        message: 'Ingresa un usuario o correo para el administrador de la clínica',
      });
    }

    const passwordHash = await argon2.hash(dto.password);
    const name = this.requireName(dto.name, 'nombre de la clínica');
    const address = this.requireName(dto.address, 'dirección de la clínica');

    let created: { userId: string; username: string; hospitalId: string };

    try {
      created = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({
          where: { name: RoleName.INSTITUTION_ADMIN },
          select: { id: true },
        });
        if (!role) {
          throw new BadRequestException({
            code: 'ROLE_NOT_FOUND',
            message: 'El rol de administrador institucional no está configurado',
          });
        }

        const username = await this.resolveUsername(tx, dto.adminUsername, adminEmail);
        await this.assertEmailAvailable(tx, adminEmail);
        const code = await this.resolveHospitalCode(tx, dto.code, name);

        const hospital = await tx.hospital.create({
          data: {
            name,
            code,
            address,
            phone: this.normalizeOptional(dto.phone),
            email,
          },
          select: { id: true, name: true, code: true },
        });

        const user = await tx.user.create({
          data: {
            username,
            email: adminEmail,
            passwordHash,
            roleId: role.id,
            hospitalId: hospital.id,
          },
          select: { id: true, username: true },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: 'HOSPITAL_SELF_REGISTER',
            entityType: 'HOSPITAL',
            entityId: hospital.id,
            metadata: { username: user.username, code: hospital.code },
          },
        });

        return { userId: user.id, username: user.username, hospitalId: hospital.id };
      });
    } catch (error) {
      this.rethrowRegistrationConflict(error);
    }

    return this.authService.login({
      identifier: created.username,
      password: dto.password,
    });
  }

  private async resolveUsername(
    tx: RegistrationClient,
    requested: string | undefined,
    email: string | null,
  ): Promise<string> {
    const explicit = requested ? this.normalizeUsername(requested) : null;

    if (explicit) {
      const duplicate = await tx.user.findUnique({
        where: { username: explicit },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          code: 'USERNAME_ALREADY_EXISTS',
          message: 'El nombre de usuario ya está registrado',
        });
      }
      return explicit;
    }

    const base = this.usernameFromEmail(email) ?? 'usuario';
    let candidate = base;
    let suffix = 1;

    while (
      await tx.user.findUnique({
        where: { username: candidate },
        select: { id: true },
      })
    ) {
      const suffixText = `${suffix++}`;
      candidate = `${base.slice(0, 80 - suffixText.length)}${suffixText}`;
    }

    return candidate;
  }

  private async assertEmailAvailable(
    tx: RegistrationClient,
    email: string | null,
  ): Promise<void> {
    if (!email) {
      return;
    }

    const duplicate = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'El correo electrónico ya está registrado',
      });
    }
  }

  private async resolveHospitalCode(
    tx: RegistrationClient,
    requested: string | undefined,
    name: string,
  ): Promise<string> {
    if (requested) {
      const code = this.normalizeHospitalCode(requested);
      if (!code) {
        throw new BadRequestException({
          code: 'HOSPITAL_INVALID_CODE',
          message: 'El código de la institución no es válido',
        });
      }

      const duplicate = await tx.hospital.findUnique({
        where: { code },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          code: 'HOSPITAL_CODE_ALREADY_EXISTS',
          message: 'Ya existe una institución con ese código',
        });
      }
      return code;
    }

    const base = this.normalizeHospitalCode(name) || 'CLINICA';
    let candidate = base;
    let suffix = 1;

    while (
      await tx.hospital.findUnique({
        where: { code: candidate },
        select: { id: true },
      })
    ) {
      const suffixText = `-${suffix++}`;
      candidate = `${base.slice(0, 30 - suffixText.length)}${suffixText}`;
    }

    return candidate;
  }

  private normalizeUsername(value: string): string {
    return value.trim().toLowerCase();
  }

  private usernameFromEmail(email: string | null): string | null {
    if (!email) {
      return null;
    }

    const local = email.split('@')[0] ?? '';
    const normalized = local
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '.')
      .replace(/[._-]{2,}/g, '.')
      .replace(/^[._-]+|[._-]+$/g, '')
      .slice(0, 80);

    return normalized || null;
  }

  private normalizeHospitalCode(value: string): string {
    return value
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30);
  }

  private normalizeEmail(value?: string | null): string | null {
    const normalized = value?.trim().toLowerCase();
    return normalized ? normalized : null;
  }

  private normalizeOptional(value?: string | null): string | null {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private requireName(value: string, field: string): string {
    const normalized = value.trim();
    if (!normalized) {
      throw new BadRequestException({
        code: 'REGISTRATION_INVALID_FIELD',
        message: `El ${field} es obligatorio`,
      });
    }
    return normalized;
  }

  private parseBirthDate(value: string): Date {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now()) {
      throw new BadRequestException({
        code: 'PATIENT_INVALID_BIRTH_DATE',
        message: 'La fecha de nacimiento no es válida',
      });
    }
    return parsed;
  }

  private rethrowRegistrationConflict(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException({
        code: 'REGISTRATION_ALREADY_EXISTS',
        message: 'El usuario, correo o código ya está registrado',
      });
    }
    throw error;
  }
}
