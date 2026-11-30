import { ConflictException } from '@nestjs/common';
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
  };
  const userPatient = {
    findMany: jest.fn().mockResolvedValue([]),
  };
  const prisma = {
    patient,
    userPatient,
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  return {
    service: new PatientsService(prisma as unknown as PrismaService),
    patient,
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
});
