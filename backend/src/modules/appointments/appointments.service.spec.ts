import { ForbiddenException, HttpException, NotFoundException } from '@nestjs/common';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { AppointmentsQueryDto } from './dto/appointments-query.dto';

type AppointmentMock = {
  findMany: jest.Mock;
  count: jest.Mock;
  groupBy: jest.Mock;
  findFirst: jest.Mock;
};

function createService() {
  const appointment: AppointmentMock = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    groupBy: jest.fn().mockResolvedValue([]),
    findFirst: jest.fn().mockResolvedValue(null),
  };

  const prisma = {
    appointment,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  const service = new AppointmentsService(prisma as unknown as PrismaService);

  return { service, appointment };
}

function actor(role: RoleName, hospitalId: string | null = null): AuthenticatedUser {
  return { id: 'user-1', username: 'user', role, hospitalId };
}

function query(overrides: Partial<AppointmentsQueryDto> = {}): AppointmentsQueryDto {
  return Object.assign(new AppointmentsQueryDto(), overrides);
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

  it('throws when an appointment is outside the actor scope', async () => {
    const { service } = createService();

    await expect(
      service.findOne('missing', actor(RoleName.RECEPTIONIST, 'hospital-1')),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
