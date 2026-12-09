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
import {
  NotificationAudience,
  NotificationSummary,
  NotificationsService,
} from '../notifications/notifications.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';
import { AppointmentsSummaryQueryDto } from './dto/appointments-summary-query.dto';
import {
  AvailabilityQueryDto,
  AvailabilitySlotsQueryDto,
} from './dto/availability-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { CreateMyAppointmentDto } from './dto/create-my-appointment.dto';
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

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const MANAGUA_TIME_ZONE = 'America/Managua';
const MANAGUA_UTC_OFFSET = '-06:00';

interface ScheduleWindow {
  startTime: Date;
  endTime: Date;
  slotDurationMinutes: number;
}

interface AppointmentRange {
  startsAt: Date;
  endsAt: Date;
}

export interface AvailabilitySlot {
  startsAt: string;
  endsAt: string;
}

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

    const notifications = [
      AppointmentStatus.CONFIRMED,
      AppointmentStatus.IN_PROGRESS,
      AppointmentStatus.COMPLETED,
      AppointmentStatus.NO_SHOW,
    ].includes(nextStatus)
      ? await this.sendAppointmentUpdateNotice(appointment.id, 'PATIENT')
      : undefined;

    return { ...(await this.findOne(id, actor)), notifications };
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

    const notifications = await this.sendAppointmentUpdateNotice(
      appointment.id,
      'PATIENT',
      { cancellationReason: reason },
    );

    return { ...(await this.findOne(id, actor)), notifications };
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

    await this.assertProfessionalAvailable(
      appointment.professionalId,
      appointment.hospitalId,
    );
    await this.assertWithinSchedule(
      appointment.professionalId,
      appointment.hospitalId,
      startsAt,
      endsAt,
    );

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

    const notifications = await this.sendAppointmentUpdateNotice(
      appointment.id,
      'PATIENT',
      { previousStartsAt: appointment.startsAt },
    );

    return { ...(await this.findOne(id, actor)), notifications };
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

    return { ...(await this.findOne(id, actor)), notifications };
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

  async findAvailabilityHospitals() {
    const hospitals = await this.prisma.hospital.findMany({
      where: {
        isActive: true,
        professionalHospitals: {
          some: {
            isActive: true,
            professional: { isActive: true },
          },
        },
      },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
        phone: true,
        _count: {
          select: {
            professionalHospitals: { where: { isActive: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return hospitals.map(({ _count, ...hospital }) => ({
      ...hospital,
      professionalsCount: _count.professionalHospitals,
    }));
  }

  async findAvailabilityProfessionals(hospitalId: string) {
    const hospital = await this.prisma.hospital.findFirst({
      where: { id: hospitalId, isActive: true },
      select: { id: true },
    });

    if (!hospital) {
      throw new NotFoundException({
        code: 'HOSPITAL_NOT_FOUND',
        message: 'La clínica seleccionada no está disponible',
      });
    }

    return this.prisma.professional.findMany({
      where: {
        isActive: true,
        specialty: { isActive: true },
        professionalHospitals: {
          some: {
            hospitalId,
            isActive: true,
            hospital: { isActive: true },
          },
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        specialty: { select: { id: true, name: true } },
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
  }

  async findAvailabilitySlots(query: AvailabilitySlotsQueryDto) {
    this.assertLocalDate(query.date);

    const assignment = await this.prisma.professionalHospital.findFirst({
      where: {
        professionalId: query.professionalId,
        hospitalId: query.hospitalId,
        isActive: true,
        professional: { isActive: true },
        hospital: { isActive: true },
      },
      select: { id: true },
    });

    if (!assignment) {
      throw new NotFoundException({
        code: 'PROFESSIONAL_NOT_AVAILABLE',
        message: 'El profesional no está disponible en la clínica seleccionada',
      });
    }

    const schedules = await this.prisma.schedule.findMany({
      where: {
        professionalId: query.professionalId,
        hospitalId: query.hospitalId,
        dayOfWeek: this.isoDayOfWeek(query.date),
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
      return { date: query.date, slots: [] as AvailabilitySlot[] };
    }

    const dayStart = new Date(this.localDateToIso(query.date, 0));
    const dayEnd = new Date(dayStart.getTime() + DAY_IN_MILLISECONDS);

    const appointments = await this.prisma.appointment.findMany({
      where: {
        professionalId: query.professionalId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        startsAt: { lt: dayEnd },
        endsAt: { gt: dayStart },
      },
      select: { startsAt: true, endsAt: true },
    });

    return {
      date: query.date,
      slots: this.buildAvailableSlots(query.date, schedules, appointments),
    };
  }

  async createMine(userId: string, dto: CreateMyAppointmentDto) {
    const patientIds = await this.resolvePatientIds(userId);

    if (!patientIds.includes(dto.patientId)) {
      throw new ForbiddenException({
        code: 'PATIENT_NOT_LINKED',
        message: 'El paciente seleccionado no está vinculado a su cuenta',
      });
    }

    const startsAt = new Date(dto.startsAt);

    if (
      Number.isNaN(startsAt.getTime()) ||
      startsAt.getUTCSeconds() !== 0 ||
      startsAt.getUTCMilliseconds() !== 0
    ) {
      throw new BadRequestException({
        code: 'INVALID_APPOINTMENT_TIME',
        message: 'La fecha u hora indicada no es válida',
      });
    }

    if (startsAt <= new Date()) {
      throw new BadRequestException({
        code: 'APPOINTMENT_TIME_IN_PAST',
        message: 'La cita debe programarse en el futuro',
      });
    }

    const assignment = await this.prisma.professionalHospital.findFirst({
      where: {
        professionalId: dto.professionalId,
        hospitalId: dto.hospitalId,
        isActive: true,
        professional: { isActive: true },
        hospital: { isActive: true },
      },
      select: { id: true },
    });

    if (!assignment) {
      throw new BadRequestException({
        code: 'APPOINTMENT_ASSIGNMENT_INVALID',
        message: 'El profesional no está disponible en la clínica seleccionada',
      });
    }

    const local = this.getManaguaDateParts(startsAt);

    const schedules = await this.prisma.schedule.findMany({
      where: {
        professionalId: dto.professionalId,
        hospitalId: dto.hospitalId,
        dayOfWeek: local.dayOfWeek,
        isActive: true,
      },
      select: {
        startTime: true,
        endTime: true,
        slotDurationMinutes: true,
      },
    });

    let durationMinutes: number | null = null;

    for (const schedule of schedules) {
      const startMinutes = this.toMinutesOfDay(schedule.startTime);
      const endMinutes = this.toMinutesOfDay(schedule.endTime);
      const duration = schedule.slotDurationMinutes;
      const isAligned = (local.minutes - startMinutes) % duration === 0;

      if (
        local.minutes >= startMinutes &&
        local.minutes + duration <= endMinutes &&
        isAligned
      ) {
        durationMinutes = duration;
        break;
      }
    }

    if (durationMinutes === null) {
      throw new BadRequestException({
        code: 'APPOINTMENT_OUTSIDE_SCHEDULE',
        message:
          'El horario seleccionado no corresponde a la disponibilidad del profesional',
      });
    }

    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);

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

    let appointmentId: string;

    try {
      appointmentId = await this.prisma.$transaction(async (transaction) => {
        const appointment = await transaction.appointment.create({
          data: {
            patientId: dto.patientId,
            professionalId: dto.professionalId,
            hospitalId: dto.hospitalId,
            createdById: userId,
            startsAt,
            endsAt,
            status: AppointmentStatus.SCHEDULED,
            reason: dto.reason?.trim() || null,
          },
          select: { id: true },
        });

        await transaction.appointmentHistory.create({
          data: {
            appointmentId: appointment.id,
            changedById: userId,
            previousStatus: null,
            newStatus: AppointmentStatus.SCHEDULED,
            comment: 'Cita agendada desde el portal del paciente',
          },
        });

        return appointment.id;
      });
    } catch (error) {
      if (this.isOverlapConstraintError(error)) {
        throw new ConflictException({
          code: 'APPOINTMENT_CONFLICT',
          message: 'El horario seleccionado no está disponible',
        });
      }
      throw error;
    }

    return this.findMineOne(userId, appointmentId);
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
      select: appointmentDetailSelect,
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

    const notifications = await this.sendAppointmentUpdateNotice(
      appointment.id,
      'STAFF',
      { cancellationReason: reason },
    );

    return { ...(await this.findMineOne(userId, id)), notifications };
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

    await this.assertProfessionalAvailable(
      appointment.professionalId,
      appointment.hospitalId,
    );
    await this.assertWithinSchedule(
      appointment.professionalId,
      appointment.hospitalId,
      startsAt,
      endsAt,
    );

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

    const notifications = await this.sendAppointmentUpdateNotice(
      appointment.id,
      'STAFF',
      { previousStartsAt: appointment.startsAt },
    );

    return { ...(await this.findMineOne(userId, id)), notifications };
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

    return { ...(await this.findMineOne(userId, id)), notifications };
  }

  private async sendAppointmentUpdateNotice(
    appointmentId: string,
    audience: NotificationAudience,
    options: {
      previousStartsAt?: Date;
      cancellationReason?: string | null;
    } = {},
  ): Promise<NotificationSummary | undefined> {
    const detail = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      select: {
        hospitalId: true,
        startsAt: true,
        status: true,
        patient: {
          select: { firstName: true, lastName: true, email: true, phone: true },
        },
        professional: {
          select: {
            firstName: true,
            lastName: true,
            user: { select: { email: true } },
          },
        },
        hospital: { select: { name: true } },
      },
    });

    if (!detail) {
      return undefined;
    }

    return this.notificationsService.sendAppointmentUpdateNotice({
      appointmentId,
      hospitalId: detail.hospitalId,
      hospitalName: detail.hospital.name,
      patient: detail.patient,
      professional: {
        firstName: detail.professional.firstName,
        lastName: detail.professional.lastName,
        email: detail.professional.user.email,
      },
      startsAt: detail.startsAt,
      previousStartsAt: options.previousStartsAt,
      status: detail.status as AppointmentStatus,
      cancellationReason: options.cancellationReason,
      audience,
    });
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

  private buildAvailableSlots(
    date: string,
    schedules: ScheduleWindow[],
    appointments: AppointmentRange[],
  ): AvailabilitySlot[] {
    const now = Date.now();
    const slots = new Map<string, AvailabilitySlot>();

    for (const schedule of schedules) {
      const startMinutes = this.toMinutesOfDay(schedule.startTime);
      const endMinutes = this.toMinutesOfDay(schedule.endTime);
      const duration = schedule.slotDurationMinutes;

      for (
        let minutes = startMinutes;
        minutes + duration <= endMinutes;
        minutes += duration
      ) {
        const startsAt = this.localDateToIso(date, minutes);
        const endsAt = this.localDateToIso(date, minutes + duration);
        const start = new Date(startsAt).getTime();
        const end = new Date(endsAt).getTime();

        if (start <= now) {
          continue;
        }

        const overlaps = appointments.some(
          (appointment) =>
            appointment.startsAt.getTime() < end &&
            appointment.endsAt.getTime() > start,
        );

        if (!overlaps) {
          slots.set(startsAt, { startsAt, endsAt });
        }
      }
    }

    return [...slots.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }

  private assertLocalDate(date: string): void {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

    if (!match) {
      throw new BadRequestException({
        code: 'INVALID_AVAILABILITY_DATE',
        message: 'La fecha indicada no es válida',
      });
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      throw new BadRequestException({
        code: 'INVALID_AVAILABILITY_DATE',
        message: 'La fecha indicada no es válida',
      });
    }
  }

  private isoDayOfWeek(date: string): number {
    const [year, month, day] = date.split('-').map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return weekday === 0 ? 7 : weekday;
  }

  private getManaguaDateParts(instant: Date): {
    date: string;
    minutes: number;
    dayOfWeek: number;
  } {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: MANAGUA_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(instant);

    const values: Record<string, string> = {};

    for (const part of parts) {
      if (part.type !== 'literal') {
        values[part.type] = part.value;
      }
    }

    const date = `${values.year}-${values.month}-${values.day}`;
    const minutes = Number(values.hour) * 60 + Number(values.minute);

    return { date, minutes, dayOfWeek: this.isoDayOfWeek(date) };
  }

  private toMinutesOfDay(time: Date): number {
    return time.getUTCHours() * 60 + time.getUTCMinutes();
  }

  private localDateToIso(date: string, minutesOfDay: number): string {
    const hours = Math.floor(minutesOfDay / 60);
    const minutes = minutesOfDay % 60;
    const pad = (value: number): string => String(value).padStart(2, '0');

    return new Date(
      `${date}T${pad(hours)}:${pad(minutes)}:00${MANAGUA_UTC_OFFSET}`,
    ).toISOString();
  }

  private isOverlapConstraintError(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) {
      return false;
    }

    const candidate = error as {
      code?: unknown;
      message?: unknown;
      meta?: { database_error?: unknown };
    };

    const text = [candidate.message, candidate.meta?.database_error]
      .filter((value): value is string => typeof value === 'string')
      .join(' ');

    return (
      candidate.code === '23P01' ||
      text.includes('appointments_no_overlap')
    );
  }
}
