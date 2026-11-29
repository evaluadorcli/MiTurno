import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ACTIVE_APPOINTMENT_STATUSES,
  AppointmentStatus,
  CLOSED_APPOINTMENT_STATUSES,
} from '../../common/enums/appointment-status.enum';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';
import { AppointmentsSummaryQueryDto } from './dto/appointments-summary-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { MyAppointmentsQueryDto } from './dto/my-appointments-query.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';

const appointmentSelect = {
  id: true,
  patientId: true,
  professionalId: true,
  hospitalId: true,
  startsAt: true,
  endsAt: true,
  status: true,
  reason: true,
  cancellationReason: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: { id: true, firstName: true, lastName: true },
  },
  professional: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      specialty: { select: { id: true, name: true } },
    },
  },
  hospital: { select: { id: true, name: true } },
} satisfies Prisma.AppointmentSelect;

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: AppointmentsQueryDto, actor: AuthenticatedUser) {
    const where = this.buildWhere(query, actor);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.appointment.findMany({
        where,
        select: appointmentSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: { startsAt: query.order ?? 'asc' },
      }),
      this.prisma.appointment.count({ where }),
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
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: appointmentSelect,
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    return appointment;
  }

  async summary(query: AppointmentsSummaryQueryDto, actor: AuthenticatedUser) {
    const filters: Prisma.AppointmentWhereInput[] = [this.buildScopeFilter(actor)];

    if (query.from || query.to) {
      filters.push({
        startsAt: {
          ...(query.from ? { gte: new Date(query.from) } : {}),
          ...(query.to ? { lte: new Date(query.to) } : {}),
        },
      });
    }

    const where: Prisma.AppointmentWhereInput = { AND: filters };
    const groups = await this.prisma.appointment.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
    });

    return groups.map((group) => ({
      status: group.status,
      count: group._count._all,
    }));
  }

  async findMine(userId: string, query: MyAppointmentsQueryDto) {
    const patientIds = await this.resolvePatientIds(userId);
    const scope = query.scope ?? 'all';
    const now = new Date();

    const where: Prisma.AppointmentWhereInput = { patientId: { in: patientIds } };

    if (scope === 'upcoming') {
      where.status = { in: ACTIVE_APPOINTMENT_STATUSES };
      where.endsAt = { gte: now };
    } else if (scope === 'past') {
      where.OR = [
        { status: { in: CLOSED_APPOINTMENT_STATUSES } },
        { endsAt: { lt: now } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.appointment.findMany({
        where,
        select: appointmentSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: { startsAt: scope === 'upcoming' ? 'asc' : 'desc' },
      }),
      this.prisma.appointment.count({ where }),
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

  async findMineOne(userId: string, id: string) {
    const patientIds = await this.resolvePatientIds(userId);
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, patientId: { in: patientIds } },
      select: appointmentSelect,
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    return appointment;
  }

  async cancelMine(userId: string, id: string, dto: CancelAppointmentDto) {
    const appointment = await this.findOwnedForUpdate(userId, id);

    if (!this.isActiveStatus(appointment.status)) {
      throw new BadRequestException({
        code: 'APPOINTMENT_NOT_CANCELLABLE',
        message: 'La cita ya no puede cancelarse en su estado actual',
      });
    }

    const reason = dto.cancellationReason?.trim() || null;

    await this.prisma.$transaction([
      this.prisma.appointment.update({
        where: { id: appointment.id },
        data: {
          status: AppointmentStatus.CANCELLED,
          cancellationReason: reason,
        },
      }),
      this.prisma.appointmentHistory.create({
        data: {
          appointmentId: appointment.id,
          changedById: userId,
          previousStatus: appointment.status,
          newStatus: AppointmentStatus.CANCELLED,
          comment: reason ?? 'Cita cancelada por el paciente',
        },
      }),
    ]);

    return this.findMineOne(userId, id);
  }

  async rescheduleMine(userId: string, id: string, dto: RescheduleAppointmentDto) {
    const appointment = await this.findOwnedForUpdate(userId, id);

    if (!this.isActiveStatus(appointment.status)) {
      throw new BadRequestException({
        code: 'APPOINTMENT_NOT_RESCHEDULABLE',
        message: 'La cita ya no puede reprogramarse en su estado actual',
      });
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException({
        code: 'INVALID_APPOINTMENT_TIME',
        message: 'La fecha u hora indicada no es válida',
      });
    }

    if (endsAt <= startsAt) {
      throw new BadRequestException({
        code: 'INVALID_APPOINTMENT_RANGE',
        message: 'La hora de fin debe ser posterior a la hora de inicio',
      });
    }

    if (startsAt <= new Date()) {
      throw new BadRequestException({
        code: 'APPOINTMENT_TIME_IN_PAST',
        message: 'La nueva cita debe programarse en el futuro',
      });
    }

    const overlap = await this.prisma.appointment.findFirst({
      where: {
        id: { not: appointment.id },
        professionalId: appointment.professionalId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true },
    });

    if (overlap) {
      throw new ConflictException({
        code: 'APPOINTMENT_CONFLICT',
        message: 'El horario seleccionado no está disponible',
      });
    }

    await this.prisma.$transaction([
      this.prisma.appointment.update({
        where: { id: appointment.id },
        data: { startsAt, endsAt },
      }),
      this.prisma.appointmentHistory.create({
        data: {
          appointmentId: appointment.id,
          changedById: userId,
          previousStatus: appointment.status,
          newStatus: appointment.status,
          comment: `Reprogramada de ${appointment.startsAt.toISOString()} a ${startsAt.toISOString()}`,
        },
      }),
    ]);

    return this.findMineOne(userId, id);
  }

  private buildWhere(
    query: AppointmentsQueryDto,
    actor: AuthenticatedUser,
  ): Prisma.AppointmentWhereInput {
    const filters: Prisma.AppointmentWhereInput[] = [this.buildScopeFilter(actor)];

    if (query.hospitalId) {
      this.assertHospitalScope(actor, query.hospitalId);
      filters.push({ hospitalId: query.hospitalId });
    }
    if (query.status) {
      filters.push({ status: query.status });
    }
    if (query.professionalId) {
      filters.push({ professionalId: query.professionalId });
    }
    if (query.patientId) {
      filters.push({ patientId: query.patientId });
    }
    if (query.from || query.to) {
      filters.push({
        startsAt: {
          ...(query.from ? { gte: new Date(query.from) } : {}),
          ...(query.to ? { lte: new Date(query.to) } : {}),
        },
      });
    }
    if (query.search) {
      filters.push({
        OR: [
          { patient: { firstName: { contains: query.search, mode: 'insensitive' } } },
          { patient: { lastName: { contains: query.search, mode: 'insensitive' } } },
          {
            professional: {
              firstName: { contains: query.search, mode: 'insensitive' },
            },
          },
          {
            professional: {
              lastName: { contains: query.search, mode: 'insensitive' },
            },
          },
        ],
      });
    }

    return { AND: filters };
  }

  private buildScopeFilter(actor: AuthenticatedUser): Prisma.AppointmentWhereInput {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return {};
    }

    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario no tiene institución asignada',
      });
    }

    if (actor.role === RoleName.DOCTOR) {
      return {
        professional: { userId: actor.id },
        hospitalId: actor.hospitalId,
      };
    }

    return { hospitalId: actor.hospitalId };
  }

  private assertHospitalScope(actor: AuthenticatedUser, hospitalId: string): void {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return;
    }
    if (!actor.hospitalId || hospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede consultar citas de otra institución',
      });
    }
  }

  private async resolvePatientIds(userId: string): Promise<string[]> {
    const links = await this.prisma.userPatient.findMany({
      where: { userId },
      select: { patientId: true },
    });

    if (links.length === 0) {
      throw new ForbiddenException({
        code: 'PATIENT_PROFILE_NOT_FOUND',
        message: 'La cuenta no está vinculada a un registro de paciente',
      });
    }

    return links.map((link) => link.patientId);
  }

  private async findOwnedForUpdate(userId: string, id: string) {
    const patientIds = await this.resolvePatientIds(userId);
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, patientId: { in: patientIds } },
      select: {
        id: true,
        patientId: true,
        professionalId: true,
        status: true,
        startsAt: true,
        endsAt: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    return appointment;
  }

  private isActiveStatus(status: string): boolean {
    return ACTIVE_APPOINTMENT_STATUSES.includes(status as AppointmentStatus);
  }
}
