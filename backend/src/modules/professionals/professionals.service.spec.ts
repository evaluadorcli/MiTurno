import { ForbiddenException } from '@nestjs/common';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ProfessionalsQueryDto } from './dto/professionals-query.dto';
import { ProfessionalsService } from './professionals.service';

function createService() {
  const professional = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    findFirst: jest.fn().mockResolvedValue(null),
  };
  const prisma = {
    professional,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  return {
    service: new ProfessionalsService(prisma as unknown as PrismaService),
    professional,
  };
}

function actor(role: RoleName, hospitalId: string | null = null): AuthenticatedUser {
  return { id: 'user-1', username: 'user', role, hospitalId };
}

function query(overrides: Partial<ProfessionalsQueryDto> = {}): ProfessionalsQueryDto {
  return Object.assign(new ProfessionalsQueryDto(), overrides);
}

describe('ProfessionalsService', () => {
  it('requires an institution scope for institution roles', async () => {
    const { service } = createService();

    await expect(
      service.findAll(query(), actor(RoleName.RECEPTIONIST)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('restricts institution roles to professionals assigned to their hospital', async () => {
    const { service, professional } = createService();

    await service.findAll(
      query(),
      actor(RoleName.RECEPTIONIST, 'hospital-1'),
    );

    const where = professional.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({
      isActive: true,
      professionalHospitals: {
        some: { hospitalId: 'hospital-1', isActive: true },
      },
    });
  });

  it('lets super administrators filter by hospital', async () => {
    const { service, professional } = createService();

    await service.findAll(
      query({ hospitalId: 'hospital-2' }),
      actor(RoleName.SUPER_ADMIN),
    );

    const where = professional.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({
      professionalHospitals: {
        some: { hospitalId: 'hospital-2', isActive: true },
      },
    });
  });
});
