import { ForbiddenException } from '@nestjs/common';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { HospitalsService } from './hospitals.service';

function createService() {
  const hospital = {
    findMany: jest.fn().mockResolvedValue([]),
    findFirst: jest.fn().mockResolvedValue(null),
    findUnique: jest.fn().mockResolvedValue({ id: 'hospital-1', code: 'CLINICA-01' }),
    update: jest.fn().mockResolvedValue({ id: 'hospital-1' }),
  };
  const auditLog = { create: jest.fn().mockResolvedValue({}) };
  const prisma = { hospital, auditLog };

  return {
    service: new HospitalsService(prisma as unknown as PrismaService),
    hospital,
    auditLog,
  };
}

function actor(role: RoleName, hospitalId: string | null = null): AuthenticatedUser {
  return { id: 'user-1', username: 'user', role, hospitalId };
}

describe('HospitalsService', () => {
  it('rejects institution admins managing another institution', async () => {
    const { service } = createService();

    await expect(
      service.update('hospital-2', { name: 'Otra' }, actor(RoleName.INSTITUTION_ADMIN, 'hospital-1')),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('prevents institution admins from changing the hospital code', async () => {
    const { service } = createService();

    await expect(
      service.update(
        'hospital-1',
        { code: 'NUEVO' },
        actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('normalizes the email and records an audit entry', async () => {
    const { service, hospital, auditLog } = createService();

    await service.update(
      'hospital-1',
      { name: ' Clínica Central ', email: ' CONTACTO@CLINICA.COM ' },
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(hospital.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'hospital-1' },
        data: { name: 'Clínica Central', email: 'contacto@clinica.com' },
      }),
    );
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'HOSPITAL_UPDATE', entityId: 'hospital-1' }),
      }),
    );
  });
});
