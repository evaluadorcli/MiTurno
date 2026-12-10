import { ConflictException, ForbiddenException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { PatientsService } from './patients.service';

function createService() {
  const patient = {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    findFirst: jest.fn().mockResolvedValue(null),
    findUnique: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({ id: 'patient-1' }),
    update: jest.fn().mockResolvedValue({ id: 'patient-1' }),
    delete: jest.fn().mockResolvedValue({ id: 'patient-1' }),
  };
  const userPatient = {
    findMany: jest.fn().mockResolvedValue([]),
    findFirst: jest.fn().mockResolvedValue(null),
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
  };
  const appointment = {
    count: jest.fn().mockResolvedValue(0),
  };
  const prisma = {
    patient,
    userPatient,
    appointment,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  return {
    service: new PatientsService(prisma as unknown as PrismaService),
    patient,
    userPatient,
    appointment,
  };
}

function patientDto(overrides: Partial<CreatePatientDto> = {}): CreatePatientDto {
  return {
    firstName: '  María ',
    middleName: ' ',
    lastName: ' González ',
    nationalId: ' 001-010190-0001A ',
    birthDate: '1992-05-28',
    email: ' PACIENTE@CORREO.COM ',
    ...overrides,
  } as CreatePatientDto;
}

describe('PatientsService', () => {
  it('normalizes patient data before creating the record', async () => {
    const { service, patient } = createService();

    await service.create(patientDto());

    expect(patient.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          firstName: 'María',
          middleName: null,
          lastName: 'González',
          nationalId: '001-010190-0001A',
          email: 'paciente@correo.com',
          birthDate: new Date('1992-05-28T00:00:00.000Z'),
        }),
      }),
    );
  });

  it('rejects a duplicate national id', async () => {
    const { service, patient } = createService();
    patient.findFirst.mockResolvedValue({ id: 'existing-patient' });

    await expect(service.create(patientDto())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('searches patients by name, document, phone or email', async () => {
    const { service, patient } = createService();
    const query = {
      page: 1,
      limit: 20,
      skip: 0,
      search: 'María',
    };

    await service.findAll(query);

    expect(patient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            { firstName: { contains: 'María', mode: 'insensitive' } },
          ]),
        }),
      }),
    );
  });

  it('updates only a patient linked to the authenticated account', async () => {
    const { service, userPatient, patient } = createService();
    userPatient.findFirst.mockResolvedValue({ id: 'link-1' });
    patient.findUnique.mockResolvedValue({ id: 'patient-1' });
    patient.findFirst.mockResolvedValue(null);

    await service.updateMine('user-1', 'patient-1', { phone: '+505 8888-0000' });

    expect(userPatient.findFirst).toHaveBeenCalledWith({
      where: { userId: 'user-1', patientId: 'patient-1' },
      select: { id: true },
    });
    expect(patient.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'patient-1' },
        data: { phone: '+505 8888-0000' },
      }),
    );
  });

  it('rejects self-service updates for unlinked patients', async () => {
    const { service } = createService();

    await expect(
      service.updateMine('user-1', 'patient-1', { phone: '+505 8888-0000' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('limits attended patients to the actor hospital', async () => {
    const { service, patient } = createService();
    const actor: AuthenticatedUser = {
      id: 'user-1',
      username: 'clinica',
      role: 'INSTITUTION_ADMIN',
      hospitalId: 'hospital-1',
    };

    await service.findAll(
      { page: 1, limit: 20, skip: 0, scope: 'attended' },
      actor,
    );

    expect(patient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          appointments: { some: { hospitalId: 'hospital-1' } },
        }),
      }),
    );
  });

  it('rejects attended scope without a hospital assignment', async () => {
    const { service } = createService();
    const actor: AuthenticatedUser = {
      id: 'user-1',
      username: 'reception',
      role: 'RECEPTIONIST',
      hospitalId: null,
    };

    await expect(
      service.findAll(
        { page: 1, limit: 20, skip: 0, scope: 'attended' },
        actor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('deactivates a patient instead of deleting the record', async () => {
    const { service, patient } = createService();
    patient.findUnique.mockResolvedValue({ id: 'patient-1', isActive: true });

    await service.deactivate('patient-1');

    expect(patient.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'patient-1' },
        data: { isActive: false },
      }),
    );
  });

  it('block hard deletion when the patient has appointments', async () => {
    const { service, patient, appointment } = createService();
    patient.findUnique.mockResolvedValue({ id: 'patient-1' });
    appointment.count.mockResolvedValue(2);

    await expect(service.remove('patient-1')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('hard deletes a patient without appointments and clears portal links', async () => {
    const { service, patient, userPatient } = createService();
    patient.findUnique.mockResolvedValue({ id: 'patient-1' });

    await service.remove('patient-1');

    expect(userPatient.deleteMany).toHaveBeenCalledWith({
      where: { patientId: 'patient-1' },
    });
    expect(patient.delete).toHaveBeenCalledWith({ where: { id: 'patient-1' } });
  });
});
