import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { AppointmentStatus } from '../../common/enums/appointment-status.enum';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppointmentsService } from './appointments.service';
import { CreateMyAppointmentDto } from './dto/create-my-appointment.dto';

type PrismaMock = {
  userPatient: { findMany: jest.Mock };
  hospital: { findMany: jest.Mock; findFirst: jest.Mock };
  professional: { findMany: jest.Mock };
  professionalHospital: { findFirst: jest.Mock };
  schedule: { findMany: jest.Mock };
  appointment: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    create: jest.Mock;
    count: jest.Mock;
    groupBy: jest.Mock;
    update: jest.Mock;
  };
  appointmentHistory: { create: jest.Mock };
  $transaction: jest.Mock;
};

function createService() {
  const prisma: PrismaMock = {
    userPatient: { findMany: jest.fn().mockResolvedValue([{ patientId: 'patient-1' }]) },
    hospital: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue({ id: 'hospital-1' }),
    },
    professional: { findMany: jest.fn().mockResolvedValue([]) },
    professionalHospital: {
      findFirst: jest.fn().mockResolvedValue({ id: 'assignment-1' }),
    },
    schedule: { findMany: jest.fn().mockResolvedValue([]) },
    appointment: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 'appointment-1' }),
      count: jest.fn().mockResolvedValue(0),
      groupBy: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({}),
    },
    appointmentHistory: { create: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn(),
  };

  prisma.$transaction.mockImplementation((operation: unknown) => {
    if (typeof operation === 'function') {
      return (operation as (client: PrismaMock) => unknown)(prisma);
    }
    return Promise.all(operation as Promise<unknown>[]);
  });

  const service = new AppointmentsService(
    prisma as unknown as PrismaService,
    {} as unknown as NotificationsService,
  );

  return { service, prisma };
}

const futureDate = '2030-01-07';
const futureStartsAt = '2030-01-07T15:00:00.000Z';
const futureEndsAt = '2030-01-07T15:30:00.000Z';

const scheduleWindow = {
  startTime: new Date('1970-01-01T08:00:00.000Z'),
  endTime: new Date('1970-01-01T12:00:00.000Z'),
  slotDurationMinutes: 30,
};

function booking(overrides: Partial<CreateMyAppointmentDto> = {}): CreateMyAppointmentDto {
  return {
    patientId: 'patient-1',
    hospitalId: 'hospital-1',
    professionalId: 'professional-1',
    startsAt: futureStartsAt,
    ...overrides,
  };
}

async function expectHttpError(
  operation: Promise<unknown>,
  exception: new (...args: never[]) => Error,
  code: string,
): Promise<void> {
  await expect(operation).rejects.toBeInstanceOf(exception);
  await operation.catch((error: { getResponse?: () => unknown }) => {
    expect(error.getResponse?.()).toMatchObject({ code });
  });
}

describe('AppointmentsService patient booking', () => {
  it('rejects booking for a patient outside the account links', async () => {
    const { service } = createService();

    await expectHttpError(
      service.createMine('user-1', booking({ patientId: 'patient-2' })),
      ForbiddenException,
      'PATIENT_NOT_LINKED',
    );
  });

  it('rejects a slot outside the professional schedule', async () => {
    const { service, prisma } = createService();
    prisma.schedule.findMany.mockResolvedValue([]);

    await expectHttpError(
      service.createMine('user-1', booking()),
      BadRequestException,
      'APPOINTMENT_OUTSIDE_SCHEDULE',
    );
  });

  it('rejects a slot that overlaps an active appointment', async () => {
    const { service, prisma } = createService();
    prisma.schedule.findMany.mockResolvedValue([scheduleWindow]);
    prisma.appointment.findFirst.mockResolvedValueOnce({ id: 'appointment-overlap' });

    await expectHttpError(
      service.createMine('user-1', booking()),
      ConflictException,
      'APPOINTMENT_CONFLICT',
    );
  });

  it('creates a scheduled appointment and records its initial history', async () => {
    const { service, prisma } = createService();
    prisma.schedule.findMany.mockResolvedValue([scheduleWindow]);
    prisma.appointment.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'appointment-1', status: AppointmentStatus.SCHEDULED });

    const result = await service.createMine(
      'user-1',
      booking({ reason: '  Dolor de cabeza  ' }),
    );

    expect(prisma.appointment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          patientId: 'patient-1',
          hospitalId: 'hospital-1',
          professionalId: 'professional-1',
          createdById: 'user-1',
          startsAt: new Date(futureStartsAt),
          endsAt: new Date(futureEndsAt),
          status: AppointmentStatus.SCHEDULED,
          reason: 'Dolor de cabeza',
        }),
      }),
    );
    expect(prisma.appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          changedById: 'user-1',
          previousStatus: null,
          newStatus: AppointmentStatus.SCHEDULED,
        }),
      }),
    );
    expect(result).toMatchObject({ id: 'appointment-1' });
  });

  it('lists only free future slots for the selected professional', async () => {
    const { service, prisma } = createService();
    prisma.schedule.findMany.mockResolvedValue([scheduleWindow]);
    prisma.appointment.findMany.mockResolvedValue([
      {
        startsAt: new Date('2030-01-07T15:00:00.000Z'),
        endsAt: new Date('2030-01-07T15:30:00.000Z'),
      },
    ]);

    const result = await service.findAvailabilitySlots({
      hospitalId: 'hospital-1',
      professionalId: 'professional-1',
      date: futureDate,
    });

    expect(result.slots).toHaveLength(7);
    expect(result.slots[0]).toEqual({
      startsAt: '2030-01-07T14:00:00.000Z',
      endsAt: '2030-01-07T14:30:00.000Z',
    });
    expect(result.slots).not.toContainEqual(
      expect.objectContaining({ startsAt: '2030-01-07T15:00:00.000Z' }),
    );
  });

  it('rejects an invalid availability date', async () => {
    const { service } = createService();

    await expectHttpError(
      service.findAvailabilitySlots({
        hospitalId: 'hospital-1',
        professionalId: 'professional-1',
        date: '2030-02-30',
      }),
      BadRequestException,
      'INVALID_AVAILABILITY_DATE',
    );
  });

  it('returns active clinics with their professional count', async () => {
    const { service, prisma } = createService();
    prisma.hospital.findMany.mockResolvedValue([
      {
        id: 'hospital-1',
        name: 'Clínica Central',
        code: 'CC',
        address: 'Managua',
        phone: null,
        _count: { professionalHospitals: 3 },
      },
    ]);

    await expect(service.findAvailabilityHospitals()).resolves.toEqual([
      {
        id: 'hospital-1',
        name: 'Clínica Central',
        code: 'CC',
        address: 'Managua',
        phone: null,
        professionalsCount: 3,
      },
    ]);
  });

  it('scopes available professionals to the selected clinic', async () => {
    const { service, prisma } = createService();
    prisma.professional.findMany.mockResolvedValue([
      {
        id: 'professional-1',
        firstName: 'Roberto',
        lastName: 'Gómez',
        specialty: { id: 'specialty-1', name: 'Cardiología' },
      },
    ]);

    const result = await service.findAvailabilityProfessionals('hospital-1');

    expect(result).toHaveLength(1);
    expect(prisma.professional.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          professionalHospitals: {
            some: {
              hospitalId: 'hospital-1',
              isActive: true,
              hospital: { isActive: true },
            },
          },
        }),
      }),
    );
  });
});
