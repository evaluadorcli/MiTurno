import { NotificationsService } from '../notifications/notifications.service';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus } from '../../common/enums/appointment-status.enum';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { MyAppointmentsQueryDto } from './dto/my-appointments-query.dto';

function createService() {
  const prisma = {
    userPatient: { findMany: jest.fn() },
    appointment: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({}),
    },
    appointmentHistory: { create: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  const service = new AppointmentsService(prisma as unknown as PrismaService, {} as unknown as NotificationsService);

  return { service, prisma };
}

function query(overrides: Partial<MyAppointmentsQueryDto> = {}): MyAppointmentsQueryDto {
  return Object.assign(new MyAppointmentsQueryDto(), overrides);
}

const ownedAppointment = {
  id: 'appointment-1',
  patientId: 'patient-1',
  professionalId: 'professional-1',
  status: AppointmentStatus.CONFIRMED,
  startsAt: new Date('2026-12-01T15:00:00.000Z'),
  endsAt: new Date('2026-12-01T15:30:00.000Z'),
};

describe('AppointmentsService patient portal', () => {
  it('rejects accounts without a linked patient', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([]);

    await expect(service.findMine('user-1', query())).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('filters upcoming appointments for the linked patients', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);

    await service.findMine('user-1', query({ scope: 'upcoming' }));

    const where = prisma.appointment.findMany.mock.calls[0][0].where;
    expect(where.patientId).toEqual({ in: ['patient-1'] });
    expect(where.status).toEqual({
      in: [
        AppointmentStatus.PENDING,
        AppointmentStatus.SCHEDULED,
        AppointmentStatus.CONFIRMED,
        AppointmentStatus.IN_PROGRESS,
      ],
    });
    expect(prisma.appointment.findMany.mock.calls[0][0].orderBy).toEqual({
      startsAt: 'asc',
    });
  });

  it('rejects cancelling an appointment outside the patient links', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst.mockResolvedValue(null);

    await expect(
      service.cancelMine('user-1', 'appointment-x', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects cancelling an appointment that is no longer active', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst.mockResolvedValue({
      ...ownedAppointment,
      status: AppointmentStatus.COMPLETED,
    });

    await expect(
      service.cancelMine('user-1', 'appointment-1', {}),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('cancels an active appointment and records history', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst
      .mockResolvedValueOnce(ownedAppointment)
      .mockResolvedValueOnce(ownedAppointment);

    await service.cancelMine('user-1', 'appointment-1', {
      cancellationReason: 'Sin disponibilidad',
    });

    expect(prisma.appointment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'appointment-1' },
        data: expect.objectContaining({
          status: AppointmentStatus.CANCELLED,
          cancellationReason: 'Sin disponibilidad',
        }),
      }),
    );
    expect(prisma.appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          previousStatus: AppointmentStatus.CONFIRMED,
          newStatus: AppointmentStatus.CANCELLED,
        }),
      }),
    );
  });

  it('rejects rescheduling into the past', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst.mockResolvedValue(ownedAppointment);

    await expect(
      service.rescheduleMine('user-1', 'appointment-1', {
        startsAt: '2020-01-01T10:00:00.000Z',
        endsAt: '2020-01-01T10:30:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects rescheduling when the professional has an overlap', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst
      .mockResolvedValueOnce(ownedAppointment)
      .mockResolvedValueOnce({ id: 'appointment-overlap' });

    await expect(
      service.rescheduleMine('user-1', 'appointment-1', {
        startsAt: '2030-12-02T15:00:00.000Z',
        endsAt: '2030-12-02T15:30:00.000Z',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('reschedules an active appointment and records history', async () => {
    const { service, prisma } = createService();
    prisma.userPatient.findMany.mockResolvedValue([{ patientId: 'patient-1' }]);
    prisma.appointment.findFirst
      .mockResolvedValueOnce(ownedAppointment)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(ownedAppointment);

    await service.rescheduleMine('user-1', 'appointment-1', {
      startsAt: '2030-12-02T15:00:00.000Z',
      endsAt: '2030-12-02T15:30:00.000Z',
    });

    expect(prisma.appointment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'appointment-1' },
        data: {
          startsAt: new Date('2030-12-02T15:00:00.000Z'),
          endsAt: new Date('2030-12-02T15:30:00.000Z'),
        },
      }),
    );
    expect(prisma.appointmentHistory.create).toHaveBeenCalledTimes(1);
  });
});
