import { ConflictException, ForbiddenException } from '@nestjs/common';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { SpecialtiesService } from './specialties.service';

const specialtyRow = {
  id: 'specialty-1',
  name: 'Cardiología',
  description: null,
  isActive: true,
  createdAt: new Date('2025-01-01T00:00:00.000Z'),
};

function createService() {
  const specialty = {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
  };
  const professional = { groupBy: jest.fn() };
  const auditLog = { create: jest.fn() };
  const prisma = {
    specialty,
    professional,
    auditLog,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  return {
    service: new SpecialtiesService(prisma as unknown as PrismaService),
    specialty,
    professional,
    auditLog,
  };
}

function actor(role: RoleName, hospitalId: string | null = null): AuthenticatedUser {
  return { id: 'user-1', username: 'user', role, hospitalId };
}

describe('SpecialtiesService', () => {
  it('returns global counts for super admins when no hospital is requested', async () => {
    const { service, specialty, professional } = createService();
    specialty.findMany.mockResolvedValue([
      { ...specialtyRow, _count: { professionals: 3 } },
    ]);

    const result = await service.findAll({}, actor(RoleName.SUPER_ADMIN));

    expect(professional.groupBy).not.toHaveBeenCalled();
    expect(result).toEqual([{ ...specialtyRow, professionalCount: 3 }]);
  });

  it('defaults institutional queries to the actor hospital', async () => {
    const { service, specialty, professional } = createService();
    specialty.findMany.mockResolvedValue([specialtyRow]);
    professional.groupBy.mockResolvedValue([]);

    await service.findAll({}, actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'));

    expect(specialty.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          professionals: {
            some: {
              professionalHospitals: {
                some: { hospitalId: 'hospital-1', isActive: true },
              },
            },
          },
        }),
      }),
    );
  });

  it('counts only professionals assigned to the requested hospital', async () => {
    const { service, specialty, professional } = createService();
    specialty.findMany.mockResolvedValue([specialtyRow]);
    professional.groupBy.mockResolvedValue([{ specialtyId: 'specialty-1', _count: 1 }]);

    const result = await service.findAll(
      { hospitalId: 'hospital-1' },
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(specialty.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          professionals: {
            some: {
              professionalHospitals: {
                some: { hospitalId: 'hospital-1', isActive: true },
              },
            },
          },
        }),
      }),
    );
    expect(professional.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          professionalHospitals: {
            some: { hospitalId: 'hospital-1', isActive: true },
          },
        },
      }),
    );
    expect(result).toEqual([{ ...specialtyRow, professionalCount: 1 }]);
  });

  it('rejects institution admins requesting another hospital', async () => {
    const { service } = createService();

    await expect(
      service.findAll(
        { hospitalId: 'hospital-2' },
        actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('includes unassigned specialties when catalog mode is requested', async () => {
    const { service, specialty, professional } = createService();
    specialty.findMany.mockResolvedValue([specialtyRow]);
    professional.groupBy.mockResolvedValue([]);

    await service.findAll(
      { catalog: 'true' },
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(specialty.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
    expect(professional.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          professionalHospitals: {
            some: { hospitalId: 'hospital-1', isActive: true },
          },
        },
      }),
    );
  });

  it('creates a specialty and records the audit entry', async () => {
    const { service, specialty, auditLog } = createService();
    specialty.findFirst.mockResolvedValue(null);
    specialty.create.mockResolvedValue(specialtyRow);

    const result = await service.create(
      { name: '  Cardiología  ', description: 'Corazón' },
      actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
    );

    expect(specialty.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { name: 'Cardiología', description: 'Corazón' },
      }),
    );
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'SPECIALTY_CREATE',
          entityType: 'SPECIALTY',
          entityId: 'specialty-1',
        }),
      }),
    );
    expect(result).toEqual({ ...specialtyRow, professionalCount: 0 });
  });

  it('rejects duplicated specialty names', async () => {
    const { service, specialty } = createService();
    specialty.findFirst.mockResolvedValue({ id: 'specialty-1' });

    await expect(
      service.create(
        { name: 'Cardiología' },
        actor(RoleName.INSTITUTION_ADMIN, 'hospital-1'),
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
