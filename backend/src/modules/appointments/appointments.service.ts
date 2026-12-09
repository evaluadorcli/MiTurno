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
import {
  addDaysToDateKey,
  dateToMinutes,
  managuaDateTime,
  managuaDayOfWeek,
  toManaguaDateKey,
  toManaguaMinutes,
} from '../../common/utils/managua-time';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';
import { AppointmentsSummaryQueryDto } from './dto/appointments-summary-query.dto';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { MyAppointmentsQueryDto } from './dto/my-appointments-query.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

const ALLOWED_STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  [AppointmentStatus.PENDING]: [
    AppointmentStatus.SCHEDULED,
    AppointmentStatus.CONFIRMED,
  ],
  [AppointmentStatus.SCHEDULED]: [
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.NO_SHOW,
  ],
  [AppointmentStatus.CONFIRMED]: [
    AppointmentStatus.IN_PROGRESS,
    AppointmentStatus.NO_SHOW,
  ],
  [AppointmentStatus.IN_PROGRESS]: [
    AppointmentStatus.COMPLETED,
    AppointmentStatus.NO_SHOW,
  ],
  [AppointmentStatus.COMPLETED]: [],
  [AppointmentStatus.CANCELLED]: [],
  [AppointmentStatus.NO_SHOW]: [],
};

const DOCTOR_ALLOWED_STATUSES: AppointmentStatus[] = [
  AppointmentStatus.IN_PROGRESS,
  AppointmentStatus.COMPLETED,
  AppointmentStatus.NO_SHOW,
];

const userSummarySelect = {
  id: true,
  username: true,
  role: { select: { name: true } },
} satisfies Prisma.UserSelect;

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
  createdBy: { select: userSummarySelect },
} satisfies Prisma.AppointmentSelect;

const appointmentDetailSelect = {
  ...appointmentSelect,
  history: {
    select: {
      id: true,
      appointmentId: true,
      previousStatus: true,
      newStatus: true,
      comment: true,
      changedAt: true,
      changedBy: { select: userSummarySelect },
    },
    orderBy: { changedAt: 'desc' },
  },
} satisfies Prisma.AppointmentSelect;

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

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
      select: appointmentDetailSelect,
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    return {
      ...appointment,
      allowedTransitions: this.allowedTransitionsFor(appointment.status, actor.role),
    };
  }

  async create(dto: CreateAppointmentDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveHospitalId(actor, dto.hospitalId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    this.validateAppointmentRange(startsAt, endsAt);

    const patient = await this.prisma.patient.findUnique({
      where: { id: dto.patientId },
      select: { id: true },
    });

    if (!patient) {
      throw new BadRequestException({
        code: 'PATIENT_NOT_FOUND',
        message: 'El paciente indicado no existe',
      });
    }

    await this.assertProfessionalAvailable(dto.professionalId, hospitalId);
    await this.assertWithinSchedule(dto.professionalId, hospitalId, startsAt, endsAt);

    const overlap = await this.prisma.appointment.findFirst({
      where: {
        professionalId: dto.professionalId,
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

    const status = dto.status ?? AppointmentStatus.SCHEDULED;

    try {
      const created = await this.prisma.$transaction(async (transaction) => {
        const appointment = await transaction.appointment.create({
          data: {
            patientId: dto.patientId,
            professionalId: dto.professionalId,
            hospitalId,
            createdById: actor.id,
            startsAt,
            endsAt,
            status,
            reason: dto.reason?.trim() || null,
          },
          select: { id: true },
        });

        await transaction.appointmentHistory.create({
          data: {
            appointmentId: appointment.id,
            changedById: actor.id,
            previousStatus: null,
            newStatus: status,
            comment: 'Cita creada',
          },
        });

        return appointment;
      });

      return this.findOne(created.id, actor);
    } catch (error) {
      if (this.isOverlapConstraintError(error)) {
        throw new ConflictException({
          code: 'APPOINTMENT_CONFLICT',
          message: 'El horario seleccionado no está disponible',
        });
      }
      throw error;
    }
  }

  async availability(query: AvailabilityQueryDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveHospitalId(actor, query.hospitalId);

    await this.assertProfessionalAvailable(query.professionalId, hospitalId);

    const dayOfWeek = managuaDayOfWeek(query.date);
    const schedules = await this.prisma.schedule.findMany({
      where: {
        professionalId: query.professionalId,
        hospitalId,
        dayOfWeek,
        isActive: true,
      },
      select: {
        startTime: true,
        endTime: true,
        slotDurationMinutes: true,
      },
      orderBy: { startTime: 'asc' },
    });

    if (schedules.length === 0) {
      return {
        date: query.date,
        professionalId: query.professionalId,
        hospitalId,
        slots: [],
      };
    }

    const dayStart = managuaDateTime(query.date, 0);
    const dayEnd = managuaDateTime(addDaysToDateKey(query.date, 1), 0);
    const appointments = await this.prisma.appointment.findMany({
      where: {
        professionalId: query.professionalId,
        hospitalId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        startsAt: { lt: dayEnd },
        endsAt: { gt: dayStart },
      },
      select: { startsAt: true, endsAt: true },
    });

    const now = new Date();
    const slots: Array<{
      startsAt: string;
      endsAt: string;
      durationMinutes: number;
    }> = [];
    const seen = new Set<string>();

    for (const schedule of schedules) {
      const scheduleStart = dateToMinutes(schedule.startTime);
      const scheduleEnd = dateToMinutes(schedule.endTime);
      const duration = schedule.slotDurationMinutes;

      if (duration <= 0 || scheduleEnd <= scheduleStart) {
        continue;
      }

      for (
        let minutes = scheduleStart;
        minutes + duration <= scheduleEnd;
        minutes += duration
      ) {
        const startsAt = managuaDateTime(query.date, minutes);
        const endsAt = new Date(startsAt.getTime() + duration * 60_000);
        const startsAtIso = startsAt.toISOString();

        if (startsAt <= now || seen.has(startsAtIso)) {
          continue;
        }

        const overlaps = appointments.some(
          (appointment) =>
            appointment.startsAt < endsAt && appointment.endsAt > startsAt,
        );

        if (overlaps) {
          continue;
        }

        seen.add(startsAtIso);
        slots.push({
          startsAt: startsAtIso,
          endsAt: endsAt.toISOString(),
          durationMinutes: duration,
        });
      }
    }

    slots.sort((left, right) => left.startsAt.localeCompare(right.startsAt));

    return {
      date: query.date,
      professionalId: query.professionalId,
      hospitalId,
      slots,
    };
  }

  async updateStatus(id: string, dto: UpdateAppointmentDto, actor: AuthenticatedUser) {
    const appointment = await this.findForUpdate(id, actor);
    const nextStatus = dto.status;

    if (appointment.status === nextStatus) {
      throw new BadRequestException({
        code: 'APPOINTMENT_STATUS_UNCHANGED',
        message: 'La cita ya se encuentra en ese estado',
      });
    }

    const allowed = this.allowedTransitionsFor(appointment.status, actor.role);
    if (!allowed.includes(nextStatus)) {
      throw new BadRequestException({
        code: 'APPOINTMENT_STATUS_TRANSITION_NOT_ALLOWED',
        message: 'La transición de estado solicitada no está permitida',
      });
    }

    const comment = dto.comment?.trim() || null;

    await this.prisma.$transaction([
      this.prisma.appointment.update({
        where: { id: appointment.id },
        data: { status: nextStatus },
      }),
      this.prisma.appointmentHistory.create({
        data: {
          appointmentId: appointment.id,
          changedById: actor.id,
          previousStatus: appointment.status,
          newStatus: nextStatus,
          comment,
        },
      }),
    ]);

    return this.findOne(id, actor);
  }

  async cancel(id: string, dto: CancelAppointmentDto, actor: AuthenticatedUser) {
    const appointment = await this.findForUpdate(id, actor);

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
          changedById: actor.id,
          previousStatus: appointment.status,
          newStatus: AppointmentStatus.CANCELLED,
          comment: reason ?? 'Cita cancelada por la institución',
        },
      }),
    ]);

    return this.findOne(id, actor);
  }

  async reschedule(
    id: string,
    dto: RescheduleAppointmentDto,
    actor: AuthenticatedUser,
  ) {
    const appointment = await this.findForUpdate(id, actor);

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
          changedById: actor.id,
          previousStatus: appointment.status,
          newStatus: appointment.status,
          comment: `Reprogramada de ${appointment.startsAt.toISOString()} a ${startsAt.toISOString()}`,
        },
      }),
    ]);

    return this.findOne(id, actor);
  }

  async notifyReschedule(id: string, actor: AuthenticatedUser) {
    const appointment = await this.findForUpdate(id, actor);

    if (!this.isActiveStatus(appointment.status)) {
      throw new BadRequestException({
        code: 'APPOINTMENT_NOT_ACTIVE',
        message: 'Solo se puede notificar el reagendamiento de una cita activa',
      });
    }

    const detail = await this.prisma.appointment.findUnique({
      where: { id: appointment.id },
      select: {
        startsAt: true,
        patient: {
          select: { firstName: true, lastName: true, email: true, phone: true },
        },
        professional: { select: { firstName: true, lastName: true } },
      },
    });

    if (!detail) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    await this.prisma.appointmentHistory.create({
      data: {
        appointmentId: appointment.id,
        changedById: actor.id,
        previousStatus: appointment.status,
        newStatus: appointment.status,
        comment: 'El paciente notificó que reagendará la cita',
      },
    });

    const notifications = await this.notificationsService.sendRescheduleNotice({
      appointmentId: appointment.id,
      hospitalId: appointment.hospitalId,
      patient: detail.patient,
      professional: detail.professional,
      startsAt: detail.startsAt,
    });

    return {
      appointment: await this.findOne(id, actor),
      notifications,
    };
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

  async notifyRescheduleMine(userId: string, id: string) {
    const appointment = await this.findOwnedForUpdate(userId, id);

    if (!this.isActiveStatus(appointment.status)) {
      throw new BadRequestException({
        code: 'APPOINTMENT_NOT_ACTIVE',
        message: 'Solo se puede notificar el reagendamiento de una cita activa',
      });
    }

    const detail = await this.prisma.appointment.findUnique({
      where: { id: appointment.id },
      select: {
        startsAt: true,
        patient: {
          select: { firstName: true, lastName: true, email: true, phone: true },
        },
        professional: { select: { firstName: true, lastName: true } },
      },
    });

    if (!detail) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Cita no encontrada',
      });
    }

    await this.prisma.appointmentHistory.create({
      data: {
        appointmentId: appointment.id,
        changedById: userId,
        previousStatus: appointment.status,
        newStatus: appointment.status,
        comment: 'El paciente notificó que reagendará la cita',
      },
    });

    const notifications = await this.notificationsService.sendRescheduleNotice({
      appointmentId: appointment.id,
      hospitalId: appointment.hospitalId,
      patient: detail.patient,
      professional: detail.professional,
      startsAt: detail.startsAt,
    });

    return {
      appointment: await this.findMineOne(userId, id),
      notifications,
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
          message: 'Debe indicar la institución de la cita',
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
        message: 'No puede gestionar citas de otra institución',
      });
    }

    return actor.hospitalId;
  }

  private async assertProfessionalAvailable(
    professionalId: string,
    hospitalId: string,
  ): Promise<void> {
    const assignment = await this.prisma.professionalHospital.findUnique({
      where: {
        professionalId_hospitalId: { professionalId, hospitalId },
      },
      select: {
        isActive: true,
        professional: { select: { isActive: true } },
        hospital: { select: { isActive: true } },
      },
    });

    if (
      !assignment ||
      !assignment.isActive ||
      !assignment.professional.isActive ||
      !assignment.hospital.isActive
    ) {
      throw new BadRequestException({
        code: 'PROFESSIONAL_NOT_AVAILABLE',
        message: 'El profesional no está habilitado en la institución',
      });
    }
  }

  private async assertWithinSchedule(
    professionalId: string,
    hospitalId: string,
    startsAt: Date,
    endsAt: Date,
  ): Promise<void> {
    const dateKey = toManaguaDateKey(startsAt);

    if (toManaguaDateKey(endsAt) !== dateKey) {
      throw new BadRequestException({
        code: 'APPOINTMENT_OUTSIDE_SCHEDULE',
        message: 'La cita debe estar dentro de un horario de atención',
      });
    }

    const startMinutes = toManaguaMinutes(startsAt);
    const endMinutes = toManaguaMinutes(endsAt);
    const duration = endMinutes - startMinutes;
    const dayOfWeek = managuaDayOfWeek(dateKey);
    const schedules = await this.prisma.schedule.findMany({
      where: { professionalId, hospitalId, dayOfWeek, isActive: true },
      select: {
        startTime: true,
        endTime: true,
        slotDurationMinutes: true,
      },
    });

    const matchesSchedule = schedules.some((schedule) => {
      const scheduleStart = dateToMinutes(schedule.startTime);
      const scheduleEnd = dateToMinutes(schedule.endTime);
      const offset = startMinutes - scheduleStart;

      return (
        schedule.slotDurationMinutes > 0 &&
        offset >= 0 &&
        endMinutes <= scheduleEnd &&
        duration === schedule.slotDurationMinutes &&
        offset % schedule.slotDurationMinutes === 0
      );
    });

    if (!matchesSchedule) {
      throw new BadRequestException({
        code: 'APPOINTMENT_OUTSIDE_SCHEDULE',
        message: 'La cita debe estar dentro de un horario de atención',
      });
    }
  }

  private validateAppointmentRange(startsAt: Date, endsAt: Date): void {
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
        message: 'La cita debe programarse en el futuro',
      });
    }
  }

  private isOverlapConstraintError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    const code = (error as { code?: string }).code;
    return code === '23P01' || error.message.includes('appointments_no_overlap');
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
        hospitalId: true,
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

  private async findForUpdate(id: string, actor: AuthenticatedUser) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: {
        id: true,
        patientId: true,
        professionalId: true,
        hospitalId: true,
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

  private allowedTransitionsFor(status: string, role: string): AppointmentStatus[] {
    const transitions = ALLOWED_STATUS_TRANSITIONS[status as AppointmentStatus] ?? [];

    if (role === RoleName.DOCTOR) {
      return transitions.filter((next) => DOCTOR_ALLOWED_STATUSES.includes(next));
    }

    return transitions;
  }

  private isActiveStatus(status: string): boolean {
    return ACTIVE_APPOINTMENT_STATUSES.includes(status as AppointmentStatus);
  }
}
