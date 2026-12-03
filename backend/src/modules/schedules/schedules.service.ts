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
import {
  dateToMinutes,
  formatMinutesAsTime,
  minutesToDate,
  parseTimeToMinutes,
  timeToDate,
} from '../../common/utils/managua-time';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { SchedulesQueryDto } from './dto/schedules-query.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';

const scheduleSelect = {
  id: true,
  professionalId: true,
  hospitalId: true,
  dayOfWeek: true,
  startTime: true,
  endTime: true,
  slotDurationMinutes: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  professional: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      specialty: { select: { id: true, name: true } },
    },
  },
  hospital: { select: { id: true, name: true } },
} satisfies Prisma.ScheduleSelect;

type ScheduleRecord = Prisma.ScheduleGetPayload<{ select: typeof scheduleSelect }>;

function mapSchedule(schedule: ScheduleRecord) {
  return {
    ...schedule,
    startTime: formatMinutesAsTime(dateToMinutes(schedule.startTime)),
    endTime: formatMinutesAsTime(dateToMinutes(schedule.endTime)),
  };
}

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: SchedulesQueryDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveQueryHospitalId(actor, query.hospitalId);
    const where: Prisma.ScheduleWhereInput = {};

    if (hospitalId) {
      where.hospitalId = hospitalId;
    }
    if (query.professionalId) {
      where.professionalId = query.professionalId;
    }
    if (query.dayOfWeek) {
      where.dayOfWeek = query.dayOfWeek;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.schedule.findMany({
        where,
        select: scheduleSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      this.prisma.schedule.count({ where }),
    ]);

    return {
      items: items.map(mapSchedule),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(id: string, actor: AuthenticatedUser) {
    const schedule = await this.prisma.schedule.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: scheduleSelect,
    });

    if (!schedule) {
      throw new NotFoundException({
        code: 'SCHEDULE_NOT_FOUND',
        message: 'Horario no encontrado',
      });
    }

    return mapSchedule(schedule);
  }

  async create(dto: CreateScheduleDto, actor: AuthenticatedUser) {
    const hospitalId = this.resolveCreateHospitalId(actor, dto.hospitalId);
    const startMinutes = parseTimeToMinutes(dto.startTime);
    const endMinutes = parseTimeToMinutes(dto.endTime);

    this.validateTimeRange(startMinutes, endMinutes);
    this.validateSlotDuration(startMinutes, endMinutes, dto.slotDurationMinutes);
    await this.assertHospitalAvailable(hospitalId);
    await this.assertProfessionalAvailable(dto.professionalId, hospitalId);

    const isActive = dto.isActive ?? true;
    if (isActive) {
      await this.assertNoOverlap({
        professionalId: dto.professionalId,
        hospitalId,
        dayOfWeek: dto.dayOfWeek,
        startMinutes,
        endMinutes,
      });
    }

    const schedule = await this.prisma.schedule.create({
      data: {
        professionalId: dto.professionalId,
        hospitalId,
        dayOfWeek: dto.dayOfWeek,
        startTime: timeToDate(dto.startTime),
        endTime: timeToDate(dto.endTime),
        slotDurationMinutes: dto.slotDurationMinutes,
        isActive,
      },
      select: scheduleSelect,
    });

    return mapSchedule(schedule);
  }

  async update(id: string, dto: UpdateScheduleDto, actor: AuthenticatedUser) {
    const current = await this.findForUpdate(id, actor);
    const dayOfWeek = dto.dayOfWeek ?? current.dayOfWeek;
    const startTime = dto.startTime ?? formatMinutesAsTime(dateToMinutes(current.startTime));
    const endTime = dto.endTime ?? formatMinutesAsTime(dateToMinutes(current.endTime));
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    const slotDurationMinutes =
      dto.slotDurationMinutes ?? current.slotDurationMinutes;
    const isActive = dto.isActive ?? current.isActive;

    this.validateTimeRange(startMinutes, endMinutes);
    this.validateSlotDuration(startMinutes, endMinutes, slotDurationMinutes);

    if (isActive) {
      await this.assertNoOverlap({
        professionalId: current.professionalId,
        hospitalId: current.hospitalId,
        dayOfWeek,
        startMinutes,
        endMinutes,
        excludeId: current.id,
      });
    }

    const schedule = await this.prisma.schedule.update({
      where: { id: current.id },
      data: {
        dayOfWeek,
        startTime: timeToDate(startTime),
        endTime: timeToDate(endTime),
        slotDurationMinutes,
        isActive,
      },
      select: scheduleSelect,
    });

    return mapSchedule(schedule);
  }

  private async findForUpdate(id: string, actor: AuthenticatedUser) {
    const schedule = await this.prisma.schedule.findFirst({
      where: { id, ...this.buildScopeFilter(actor) },
      select: {
        id: true,
        professionalId: true,
        hospitalId: true,
        dayOfWeek: true,
        startTime: true,
        endTime: true,
        slotDurationMinutes: true,
        isActive: true,
      },
    });

    if (!schedule) {
      throw new NotFoundException({
        code: 'SCHEDULE_NOT_FOUND',
        message: 'Horario no encontrado',
      });
    }

    return schedule;
  }

  private async assertNoOverlap(input: {
    professionalId: string;
    hospitalId: string;
    dayOfWeek: number;
    startMinutes: number;
    endMinutes: number;
    excludeId?: string;
  }): Promise<void> {
    const overlap = await this.prisma.schedule.findFirst({
      where: {
        professionalId: input.professionalId,
        hospitalId: input.hospitalId,
        dayOfWeek: input.dayOfWeek,
        isActive: true,
        startTime: { lt: minutesToDate(input.endMinutes) },
        endTime: { gt: minutesToDate(input.startMinutes) },
        ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
      },
      select: { id: true },
    });

    if (overlap) {
      throw new ConflictException({
        code: 'SCHEDULE_CONFLICT',
        message: 'El horario se superpone con otro horario activo del profesional',
      });
    }
  }

  private async assertHospitalAvailable(hospitalId: string): Promise<void> {
    const hospital = await this.prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: { id: true, isActive: true },
    });

    if (!hospital || !hospital.isActive) {
      throw new BadRequestException({
        code: 'HOSPITAL_NOT_FOUND',
        message: 'La institución indicada no existe o está inactiva',
      });
    }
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
      },
    });

    if (!assignment || !assignment.isActive || !assignment.professional.isActive) {
      throw new BadRequestException({
        code: 'PROFESSIONAL_NOT_AVAILABLE',
        message: 'El profesional no está habilitado en la institución',
      });
    }
  }

  private validateTimeRange(startMinutes: number, endMinutes: number): void {
    if (endMinutes <= startMinutes) {
      throw new BadRequestException({
        code: 'SCHEDULE_TIME_INVALID',
        message: 'La hora de fin debe ser posterior a la hora de inicio',
      });
    }
  }

  private validateSlotDuration(
    startMinutes: number,
    endMinutes: number,
    slotDurationMinutes: number,
  ): void {
    if (slotDurationMinutes > endMinutes - startMinutes) {
      throw new BadRequestException({
        code: 'SCHEDULE_SLOT_DURATION_INVALID',
        message: 'La duración del turno no puede superar el rango del horario',
      });
    }
  }

  private resolveQueryHospitalId(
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
        message: 'No puede consultar horarios de otra institución',
      });
    }

    return actor.hospitalId;
  }

  private resolveCreateHospitalId(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): string {
    if (actor.role === RoleName.SUPER_ADMIN) {
      if (!requestedHospitalId) {
        throw new BadRequestException({
          code: 'HOSPITAL_REQUIRED',
          message: 'Debe indicar la institución del horario',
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
        message: 'No puede administrar horarios de otra institución',
      });
    }

    return actor.hospitalId;
  }

  private buildScopeFilter(actor: AuthenticatedUser): Prisma.ScheduleWhereInput {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return {};
    }

    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario no tiene institución asignada',
      });
    }

    return { hospitalId: actor.hospitalId };
  }
}
