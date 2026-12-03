import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { timeToDate } from '../../common/utils/managua-time';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { SchedulesService } from './schedules.service';

function createService() {
  const schedule = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({
      id: 'schedule-1',
      professionalId: 'professional-1',
      hospitalId: 'hospital-1',
      dayOfWeek: 1,
      startTime: timeToDate('08:00'),
      endTime: timeToDate('12:00'),
      slotDurationMinutes: 30,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      professional: {
        id: 'professional-1',
        firstName: 'Roberto',
        lastName: 'Gómez',
        specialty: { id: 'specialty-1', name: 'Cardiología' },
      },
      hospital: { id: 'hospital-1', name: 'Hospital Demo' },
    }),
    update: jest.fn().mockResolvedValue({}),
  };
  const hospital = {
    findUnique: jest.fn().mockResolvedValue({ id: 'hospital-1', isActive: true }),
  };
  const professionalHospital = {
    findUnique: jest.fn().mockResolvedValue({
      isActive: true,
      professional: { isActive: true },
    }),
  };
  const prisma = {
    schedule,
    hospital,
    professionalHospital,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  return {
    service: new SchedulesService(prisma as unknown as PrismaService),
    schedule,
  };
}

function actor(): AuthenticatedUser {
  return {
    id: 'user-1',
    username: 'admin',
    role: RoleName.INSTITUTION_ADMIN,
    hospitalId: 'hospital-1',
  };
}

function scheduleDto(overrides: Partial<CreateScheduleDto> = {}): CreateScheduleDto {
  return {
    professionalId: 'professional-1',
    dayOfWeek: 1,
    startTime: '08:00',
    endTime: '12:00',
    slotDurationMinutes: 30,
    ...overrides,
  } as CreateScheduleDto;
}

describe('SchedulesService', () => {
  it('rejects schedules whose end time is not after the start time', async () => {
    const { service } = createService();

    await expect(
      service.create(scheduleDto({ startTime: '12:00', endTime: '08:00' }), actor()),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a slot duration longer than the schedule range', async () => {
    const { service } = createService();

    await expect(
      service.create(scheduleDto({ slotDurationMinutes: 300 }), actor()),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects schedules that overlap another active schedule', async () => {
    const { service, schedule } = createService();
    schedule.findFirst.mockResolvedValue({ id: 'schedule-overlap' });

    await expect(service.create(scheduleDto(), actor())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('creates a schedule and returns its times as HH:mm', async () => {
    const { service, schedule } = createService();

    const result = await service.create(scheduleDto(), actor());

    expect(schedule.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          professionalId: 'professional-1',
          hospitalId: 'hospital-1',
          dayOfWeek: 1,
          startTime: timeToDate('08:00'),
          endTime: timeToDate('12:00'),
          slotDurationMinutes: 30,
        }),
      }),
    );
    expect(result.startTime).toBe('08:00');
    expect(result.endTime).toBe('12:00');
  });
});
