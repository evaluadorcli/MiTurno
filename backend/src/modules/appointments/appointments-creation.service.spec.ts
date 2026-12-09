import { NotificationsService } from '../notifications/notifications.service';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AppointmentStatus } from '../../common/enums/appointment-status.enum';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  managuaDayOfWeek,
  timeToDate,
} from '../../common/utils/managua-time';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

const DATE = '2099-01-05';
const DAY_OF_WEEK = managuaDayOfWeek(DATE);
const STARTS_AT = '2099-01-05T14:00:00.000Z';
const ENDS_AT = '2099-01-05T14:30:00.000Z';

function createService() {
  const appointment = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    groupBy: jest.fn().mockResolvedValue([]),
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({ id: 'appointment-1' }),
    update: jest.fn().mockResolvedValue({}),
  };
  const appointmentHistory = {
    create: jest.fn().mockResolvedValue({}),
  };
  const patient = {
    findUnique: jest.fn().mockResolvedValue({ id: 'patient-1' }),
  };
  const professionalHospital = {
    findUnique: jest.fn().mockResolvedValue({
      isActive: true,
      professional: { isActive: true },
      hospital: { isActive: true },
    }),
  };
  const schedule = {
    findMany: jest.fn().mockResolvedValue([]),
  };

  const prisma = {
    appointment,
    appointmentHistory,
    patient,
    professionalHospital,
    schedule,
  } as unknown as {
    appointment: typeof appointment;
    appointmentHistory: typeof appointmentHistory;
    patient: typeof patient;
    professionalHospital: typeof professionalHospital;
    schedule: typeof schedule;
    $transaction: jest.Mock;
  };

  prisma.$transaction = jest.fn(async (operation: unknown) => {
    if (typeof operation === 'function') {
      return operation(prisma);
    }
    return Promise.all(operation as Promise<unknown>[]);
  });

  const service = new AppointmentsService(prisma as unknown as PrismaService, {} as unknown as NotificationsService);

  return {
    service,
    appointment,
    appointmentHistory,
    patient,
    professionalHospital,
    schedule,
  };
}

function actor(): AuthenticatedUser {
  return {
    id: 'user-1',
    username: 'recepcion',
    role: RoleName.RECEPTIONIST,
    hospitalId: 'hospital-1',
  };
}

function availabilityQuery(): AvailabilityQueryDto {
  return {
    professionalId: 'professional-1',
    date: DATE,
  } as AvailabilityQueryDto;
}

function createDto(overrides: Partial<CreateAppointmentDto> = {}): CreateAppointmentDto {
  return {
    patientId: 'patient-1',
    professionalId: 'professional-1',
    startsAt: STARTS_AT,
    endsAt: ENDS_AT,
    ...overrides,
  } as CreateAppointmentDto;
}

const appointmentDetail = {
  id: 'appointment-1',
  patientId: 'patient-1',
  professionalId: 'professional-1',
  hospitalId: 'hospital-1',
  startsAt: new Date(STARTS_AT),
  endsAt: new Date(ENDS_AT),
  status: AppointmentStatus.SCHEDULED,
  reason: 'Control de presión arterial',
  cancellationReason: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  patient: { id: 'patient-1', firstName: 'María', lastName: 'González' },
  professional: {
    id: 'professional-1',
    firstName: 'Roberto',
    lastName: 'Gómez',
    specialty: { id: 'specialty-1', name: 'Cardiología' },
  },
  hospital: { id: 'hospital-1', name: 'Hospital Demo' },
  createdBy: {
    id: 'user-1',
    username: 'recepcion',
    role: { name: RoleName.RECEPTIONIST },
  },
  history: [],
};

describe('AppointmentsService creation and availability', () => {
  it('returns only free slots inside the professional schedule', async () => {
    const { service, schedule, appointment } = createService();
    schedule.findMany.mockResolvedValue([
      {
        startTime: timeToDate('08:00'),
        endTime: timeToDate('10:00'),
        slotDurationMinutes: 30,
      },
    ]);
    appointment.findMany.mockResolvedValue([
      {
        startsAt: new Date('2099-01-05T14:30:00.000Z'),
        endsAt: new Date('2099-01-05T15:00:00.000Z'),
      },
    ]);

    const result = await service.availability(availabilityQuery(), actor());

    expect(schedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ dayOfWeek: DAY_OF_WEEK }),
      }),
    );
    expect(result.slots.map((slot) => slot.startsAt)).toEqual([
      '2099-01-05T14:00:00.000Z',
      '2099-01-05T15:00:00.000Z',
      '2099-01-05T15:30:00.000Z',
    ]);
  });

  it('rejects an appointment outside the professional schedule', async () => {
    const { service, schedule } = createService();
    schedule.findMany.mockResolvedValue([
      {
        startTime: timeToDate('08:00'),
        endTime: timeToDate('12:00'),
        slotDurationMinutes: 30,
      },
    ]);

    await expect(
      service.create(
        createDto({
          startsAt: '2099-01-05T13:00:00.000Z',
          endsAt: '2099-01-05T13:30:00.000Z',
        }),
        actor(),
      ),
    ).rejects.toMatchObject({
      response: { code: 'APPOINTMENT_OUTSIDE_SCHEDULE' },
    });
  });

  it('rejects an appointment that overlaps an active appointment', async () => {
    const { service, schedule, appointment } = createService();
    schedule.findMany.mockResolvedValue([
      {
        startTime: timeToDate('08:00'),
        endTime: timeToDate('12:00'),
        slotDurationMinutes: 30,
      },
    ]);
    appointment.findFirst.mockResolvedValue({ id: 'appointment-overlap' });

    await expect(service.create(createDto(), actor())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('creates the appointment and its initial history entry', async () => {
    const { service, schedule, appointment, appointmentHistory } = createService();
    schedule.findMany.mockResolvedValue([
      {
        startTime: timeToDate('08:00'),
        endTime: timeToDate('12:00'),
        slotDurationMinutes: 30,
      },
    ]);
    appointment.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(appointmentDetail);

    const result = await service.create(
      createDto({ reason: ' Control de presión arterial ' }),
      actor(),
    );

    expect(appointment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          patientId: 'patient-1',
          professionalId: 'professional-1',
          hospitalId: 'hospital-1',
          createdById: 'user-1',
          status: AppointmentStatus.SCHEDULED,
          reason: 'Control de presión arterial',
        }),
      }),
    );
    expect(appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          changedById: 'user-1',
          previousStatus: null,
          newStatus: AppointmentStatus.SCHEDULED,
        }),
      }),
    );
    expect(result.id).toBe('appointment-1');
    expect(result.allowedTransitions).toEqual([
      AppointmentStatus.CONFIRMED,
      AppointmentStatus.NO_SHOW,
    ]);
  });

  it('rejects creating an appointment for a missing patient', async () => {
    const { service, patient } = createService();
    patient.findUnique.mockResolvedValue(null);

    await expect(service.create(createDto(), actor())).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
