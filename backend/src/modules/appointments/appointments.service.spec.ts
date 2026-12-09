import { NotificationsService } from '../notifications/notifications.service';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus } from '../../common/enums/appointment-status.enum';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';
import { AppointmentsSummaryQueryDto } from './dto/appointments-summary-query.dto';

type AppointmentMock = {
  findMany: jest.Mock;
  count: jest.Mock;
  groupBy: jest.Mock;
  findFirst: jest.Mock;
  findUnique: jest.Mock;
  update: jest.Mock;
};

function createService() {
  const appointment: AppointmentMock = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    groupBy: jest.fn().mockResolvedValue([]),
    findFirst: jest.fn().mockResolvedValue(null),
    findUnique: jest.fn().mockResolvedValue(null),
    update: jest.fn().mockResolvedValue({}),
  };

  const appointmentHistory = {
    create: jest.fn().mockResolvedValue({}),
  };

  const prisma = {
    appointment,
    appointmentHistory,
    professionalHospital: {
      findUnique: jest.fn().mockResolvedValue({
        isActive: true,
        professional: { isActive: true },
        hospital: { isActive: true },
      }),
    },
    schedule: {
      findMany: jest.fn().mockResolvedValue([
        {
          startTime: new Date('1970-01-01T08:00:00.000Z'),
          endTime: new Date('1970-01-01T17:00:00.000Z'),
          slotDurationMinutes: 30,
        },
      ]),
    },
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  const notifications = {
    sendRescheduleNotice: jest.fn().mockResolvedValue({ created: 0, sent: 0, notSent: 0 }),
    sendAppointmentUpdateNotice: jest
      .fn()
      .mockResolvedValue({ created: 0, sent: 0, notSent: 0 }),
  };

  const service = new AppointmentsService(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
  );

  return { service, appointment, appointmentHistory, notifications };
}

const managedAppointment = {
  id: 'appointment-1',
  patientId: 'patient-1',
  professionalId: 'professional-1',
  hospitalId: 'hospital-1',
  status: AppointmentStatus.CONFIRMED,
  startsAt: new Date('2026-12-01T15:00:00.000Z'),
  endsAt: new Date('2026-12-01T15:30:00.000Z'),
};

function actor(role: RoleName, hospitalId: string | null = null): AuthenticatedUser {
  return { id: 'user-1', username: 'user', role, hospitalId };
}

function query(overrides: Partial<AppointmentsQueryDto> = {}): AppointmentsQueryDto {
  return Object.assign(new AppointmentsQueryDto(), overrides);
}

function summaryQuery(
  overrides: Partial<AppointmentsSummaryQueryDto> = {},
): AppointmentsSummaryQueryDto {
  return Object.assign(new AppointmentsSummaryQueryDto(), overrides);
}

async function expectHttpError(
  operation: Promise<unknown>,
  exception: new (...args: never[]) => HttpException,
  code: string,
): Promise<void> {
  await expect(operation).rejects.toBeInstanceOf(exception);
  await operation.catch((error: HttpException) => {
    expect(error.getResponse()).toMatchObject({ code });
  });
}

describe('AppointmentsService', () => {
  it('requires an institution scope for institution roles', async () => {
    const { service } = createService();

    await expectHttpError(
      service.findAll(query(), actor(RoleName.INSTITUTION_ADMIN)),
      ForbiddenException,
      'HOSPITAL_SCOPE_REQUIRED',
    );
  });

  it('restricts institution administrators to their own hospital', async () => {
    const { service, appointment } = createService();

    await service.findAll(query(), actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'));

    const where = appointment.findMany.mock.calls[0][0].where;
    expect(where).toEqual({ AND: [{ hospitalId: 'hospital-1' }] });
  });

  it('prevents institution administrators from querying another hospital', async () => {
    const { service } = createService();

    await expectHttpError(
      service.findAll(
        query({ hospitalId: 'hospital-2' }),
        actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
      ),
      ForbiddenException,
      'HOSPITAL_SCOPE_FORBIDDEN',
    );
  });

  it('restricts doctors to their own appointments in their hospital', async () => {
    const { service, appointment } = createService();

    await service.findAll(query(), actor(RoleName.DOCTOR, 'hospital-1'));

    const where = appointment.findMany.mock.calls[0][0].where;
    expect(where).toEqual({
      AND: [{ professional: { userId: 'user-1' }, hospitalId: 'hospital-1' }],
    });
  });

  it('lets super administrators filter by hospital', async () => {
    const { service, appointment } = createService();

    await service.findAll(query({ hospitalId: 'hospital-2' }), actor(RoleName.SUPER_ADMIN));

    const where = appointment.findMany.mock.calls[0][0].where;
    expect(where).toEqual({ AND: [{}, { hospitalId: 'hospital-2' }] });
  });

  it('summarizes appointments scoped to the actor institution', async () => {
    const { service, appointment } = createService();
    appointment.groupBy.mockResolvedValue([
      { status: AppointmentStatus.CONFIRMED, _count: { _all: 2 } },
      { status: AppointmentStatus.CANCELLED, _count: { _all: 1 } },
    ]);

    const result = await service.summary(
      summaryQuery(),
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(result).toEqual([
      { status: AppointmentStatus.CONFIRMED, count: 2 },
      { status: AppointmentStatus.CANCELLED, count: 1 },
    ]);
    expect(appointment.groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: { AND: [{ hospitalId: 'hospital-1' }] },
      _count: { _all: true },
    });
  });

  it('applies the requested date range to the appointment summary', async () => {
    const { service, appointment } = createService();

    await service.summary(
      summaryQuery({
        from: '2026-12-01T00:00:00.000Z',
        to: '2026-12-31T23:59:59.999Z',
      }),
      actor(RoleName.SUPER_ADMIN),
    );

    expect(appointment.groupBy.mock.calls[0][0].where).toEqual({
      AND: [
        {},
        {
          startsAt: {
            gte: new Date('2026-12-01T00:00:00.000Z'),
            lte: new Date('2026-12-31T23:59:59.999Z'),
          },
        },
      ],
    });
  });

  it('throws when an appointment is outside the actor scope', async () => {
    const { service } = createService();

    await expect(
      service.findOne('missing', actor(RoleName.RECEPTIONIST, 'hospital-1')),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('exposes the transitions allowed for the actor role', async () => {
    const { service, appointment } = createService();
    appointment.findFirst.mockResolvedValue({
      ...managedAppointment,
      createdBy: { id: 'user-2', username: 'recepcion', role: { name: 'RECEPTIONIST' } },
      history: [],
    });

    const result = await service.findOne(
      'appointment-1',
      actor(RoleName.RECEPTIONIST, 'hospital-1'),
    );

    expect(result.allowedTransitions).toEqual([
      AppointmentStatus.IN_PROGRESS,
      AppointmentStatus.NO_SHOW,
    ]);
  });

  it('rejects transitions that are not allowed from the current status', async () => {
    const { service, appointment } = createService();
    appointment.findFirst.mockResolvedValue({
      ...managedAppointment,
      status: AppointmentStatus.COMPLETED,
    });

    await expectHttpError(
      service.updateStatus(
        'appointment-1',
        { status: AppointmentStatus.CONFIRMED },
        actor(RoleName.RECEPTIONIST, 'hospital-1'),
      ),
      BadRequestException,
      'APPOINTMENT_STATUS_TRANSITION_NOT_ALLOWED',
    );
  });

  it('restricts doctors to attention status transitions', async () => {
    const { service, appointment } = createService();
    appointment.findFirst.mockResolvedValue({
      ...managedAppointment,
      status: AppointmentStatus.PENDING,
    });

    await expectHttpError(
      service.updateStatus(
        'appointment-1',
        { status: AppointmentStatus.SCHEDULED },
        actor(RoleName.DOCTOR, 'hospital-1'),
      ),
      BadRequestException,
      'APPOINTMENT_STATUS_TRANSITION_NOT_ALLOWED',
    );
  });

  it('updates the status and records who changed it', async () => {
    const { service, appointment, appointmentHistory, notifications } = createService();
    appointment.findFirst
      .mockResolvedValueOnce(managedAppointment)
      .mockResolvedValueOnce({
        ...managedAppointment,
        createdBy: { id: 'user-2', username: 'recepcion', role: { name: 'RECEPTIONIST' } },
        history: [],
      });
    appointment.findUnique.mockResolvedValue({
      hospitalId: 'hospital-1',
      startsAt: managedAppointment.startsAt,
      status: AppointmentStatus.IN_PROGRESS,
      patient: { firstName: 'María', lastName: 'González', email: null, phone: null },
      professional: {
        firstName: 'Sofía',
        lastName: 'Martínez',
        user: { email: null },
      },
      hospital: { name: 'Hospital Demo' },
    });

    const result = await service.updateStatus(
      'appointment-1',
      { status: AppointmentStatus.IN_PROGRESS, comment: 'Paciente en sala' },
      actor(RoleName.DOCTOR, 'hospital-1'),
    );

    expect(appointment.update).toHaveBeenCalledWith({
      where: { id: 'appointment-1' },
      data: { status: AppointmentStatus.IN_PROGRESS },
    });
    expect(appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          changedById: 'user-1',
          previousStatus: AppointmentStatus.CONFIRMED,
          newStatus: AppointmentStatus.IN_PROGRESS,
          comment: 'Paciente en sala',
        }),
      }),
    );
    expect(result.id).toBe('appointment-1');
    expect(notifications.sendAppointmentUpdateNotice).toHaveBeenCalledWith(
      expect.objectContaining({
        appointmentId: 'appointment-1',
        audience: 'PATIENT',
        status: AppointmentStatus.IN_PROGRESS,
      }),
    );
  });

  it('rejects cancelling an appointment outside the institution scope', async () => {
    const { service } = createService();

    await expect(
      service.cancel('appointment-1', {}, actor(RoleName.RECEPTIONIST, 'hospital-1')),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects cancelling an appointment that is already closed', async () => {
    const { service, appointment } = createService();
    appointment.findFirst.mockResolvedValue({
      ...managedAppointment,
      status: AppointmentStatus.CANCELLED,
    });

    await expectHttpError(
      service.cancel(
        'appointment-1',
        {},
        actor(RoleName.RECEPTIONIST, 'hospital-1'),
      ),
      BadRequestException,
      'APPOINTMENT_NOT_CANCELLABLE',
    );
  });

  it('cancels an active appointment and records history', async () => {
    const { service, appointment, appointmentHistory, notifications } = createService();
    appointment.findFirst
      .mockResolvedValueOnce(managedAppointment)
      .mockResolvedValueOnce({ ...managedAppointment, status: AppointmentStatus.CANCELLED });
    appointment.findUnique.mockResolvedValue({
      hospitalId: 'hospital-1',
      startsAt: managedAppointment.startsAt,
      status: AppointmentStatus.CANCELLED,
      patient: { firstName: 'María', lastName: 'González', email: null, phone: null },
      professional: {
        firstName: 'Sofía',
        lastName: 'Martínez',
        user: { email: null },
      },
      hospital: { name: 'Hospital Demo' },
    });

    await service.cancel(
      'appointment-1',
      { cancellationReason: 'Profesional no disponible' },
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(appointment.update).toHaveBeenCalledWith({
      where: { id: 'appointment-1' },
      data: {
        status: AppointmentStatus.CANCELLED,
        cancellationReason: 'Profesional no disponible',
      },
    });
    expect(appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          changedById: 'user-1',
          previousStatus: AppointmentStatus.CONFIRMED,
          newStatus: AppointmentStatus.CANCELLED,
        }),
      }),
    );
    expect(notifications.sendAppointmentUpdateNotice).toHaveBeenCalledWith(
      expect.objectContaining({
        appointmentId: 'appointment-1',
        audience: 'PATIENT',
        status: AppointmentStatus.CANCELLED,
        cancellationReason: 'Profesional no disponible',
      }),
    );
  });

  it('rejects rescheduling when the professional has an overlap', async () => {
    const { service, appointment } = createService();
    appointment.findFirst
      .mockResolvedValueOnce(managedAppointment)
      .mockResolvedValueOnce({ id: 'appointment-overlap' });

    await expectHttpError(
      service.reschedule(
        'appointment-1',
        {
          startsAt: '2030-12-02T15:00:00.000Z',
          endsAt: '2030-12-02T15:30:00.000Z',
        },
        actor(RoleName.RECEPTIONIST, 'hospital-1'),
      ),
      ConflictException,
      'APPOINTMENT_CONFLICT',
    );
  });

  it('reschedules an active appointment and records history', async () => {
    const { service, appointment, appointmentHistory, notifications } = createService();
    appointment.findFirst
      .mockResolvedValueOnce(managedAppointment)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(managedAppointment);
    appointment.findUnique.mockResolvedValue({
      hospitalId: 'hospital-1',
      startsAt: new Date('2030-12-02T15:00:00.000Z'),
      status: AppointmentStatus.CONFIRMED,
      patient: { firstName: 'María', lastName: 'González', email: null, phone: null },
      professional: {
        firstName: 'Sofía',
        lastName: 'Martínez',
        user: { email: null },
      },
      hospital: { name: 'Hospital Demo' },
    });

    await service.reschedule(
      'appointment-1',
      {
        startsAt: '2030-12-02T15:00:00.000Z',
        endsAt: '2030-12-02T15:30:00.000Z',
      },
      actor(RoleName.RECEPTIONIST, 'hospital-1'),
    );

    expect(appointment.update).toHaveBeenCalledWith({
      where: { id: 'appointment-1' },
      data: {
        startsAt: new Date('2030-12-02T15:00:00.000Z'),
        endsAt: new Date('2030-12-02T15:30:00.000Z'),
      },
    });
    expect(appointmentHistory.create).toHaveBeenCalledTimes(1);
    expect(notifications.sendAppointmentUpdateNotice).toHaveBeenCalledWith(
      expect.objectContaining({
        appointmentId: 'appointment-1',
        audience: 'PATIENT',
        previousStartsAt: managedAppointment.startsAt,
      }),
    );
  });

  it('rejects rescheduling outside the professional schedule', async () => {
    const { service, appointment } = createService();
    appointment.findFirst.mockResolvedValueOnce(managedAppointment);

    await expectHttpError(
      service.reschedule(
        'appointment-1',
        {
          startsAt: '2030-12-02T23:00:00.000Z',
          endsAt: '2030-12-02T23:30:00.000Z',
        },
        actor(RoleName.RECEPTIONIST, 'hospital-1'),
      ),
      BadRequestException,
      'APPOINTMENT_OUTSIDE_SCHEDULE',
    );
  });

  it('records a reschedule notice and dispatches notifications', async () => {
    const { service, appointment, appointmentHistory, notifications } = createService();
    appointment.findFirst
      .mockResolvedValueOnce(managedAppointment)
      .mockResolvedValueOnce({
        ...managedAppointment,
        createdBy: { id: 'user-1', username: 'admin', role: { name: 'INSTITUTION_ADMIN' } },
        history: [],
      });
    appointment.findUnique.mockResolvedValue({
      startsAt: managedAppointment.startsAt,
      patient: { firstName: 'María', lastName: 'González', email: null, phone: null },
      professional: { firstName: 'Sofía', lastName: 'Martínez' },
    });
    notifications.sendRescheduleNotice.mockResolvedValue({ created: 2, sent: 0, notSent: 2 });

    const result = await service.notifyReschedule(
      'appointment-1',
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(appointmentHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          appointmentId: 'appointment-1',
          previousStatus: AppointmentStatus.CONFIRMED,
          newStatus: AppointmentStatus.CONFIRMED,
        }),
      }),
    );
    expect(notifications.sendRescheduleNotice).toHaveBeenCalledWith(
      expect.objectContaining({ appointmentId: 'appointment-1', hospitalId: 'hospital-1' }),
    );
    expect(result.notifications).toEqual({ created: 2, sent: 0, notSent: 2 });
  });
});
