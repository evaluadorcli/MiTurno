import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuthService } from './auth.service';
import { RegistrationService } from './registration.service';

jest.mock('argon2', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
}));

describe('RegistrationService', () => {
  const tx = {
    role: { findUnique: jest.fn() },
    user: { findUnique: jest.fn(), create: jest.fn() },
    patient: { findFirst: jest.fn(), create: jest.fn() },
    userPatient: { create: jest.fn() },
    hospital: { findUnique: jest.fn(), create: jest.fn() },
    auditLog: { create: jest.fn() },
  };

  const prisma = {
    $transaction: jest.fn(),
  } as unknown as PrismaService;
  const auth = {
    login: jest.fn(),
  } as unknown as AuthService;

  let service: RegistrationService;

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.$transaction as jest.Mock).mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );

    tx.role.findUnique.mockResolvedValue({ id: 'role-1' });
    tx.user.findUnique.mockResolvedValue(null);
    tx.user.create.mockResolvedValue({ id: 'user-1', username: 'juan.perez' });
    tx.patient.findFirst.mockResolvedValue(null);
    tx.patient.create.mockResolvedValue({ id: 'patient-1' });
    tx.userPatient.create.mockResolvedValue({});
    tx.hospital.findUnique.mockResolvedValue(null);
    tx.hospital.create.mockResolvedValue({
      id: 'hospital-1',
      name: 'Clínica San José',
      code: 'CLINICA-SAN-JOSE',
    });
    tx.auditLog.create.mockResolvedValue({});
    (auth.login as jest.Mock).mockResolvedValue({ accessToken: 'signed-token' });

    service = new RegistrationService(prisma, auth);
  });

  it('creates a patient account, patient record and link in one transaction', async () => {
    const result = await service.registerPatient({
      username: 'juan.perez',
      email: 'juan.perez@gmail.com',
      password: 'Password123!',
      firstName: 'Juan',
      lastName: 'Pérez',
      birthDate: '1990-01-01',
    });

    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          username: 'juan.perez',
          email: 'juan.perez@gmail.com',
          passwordHash: 'hashed-password',
          roleId: 'role-1',
          hospitalId: null,
        }),
      }),
    );
    expect(tx.patient.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          firstName: 'Juan',
          lastName: 'Pérez',
          email: 'juan.perez@gmail.com',
        }),
      }),
    );
    expect(tx.userPatient.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', patientId: 'patient-1' },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'PATIENT_SELF_REGISTER' }),
      }),
    );
    expect(auth.login).toHaveBeenCalledWith({
      identifier: 'juan.perez',
      password: 'Password123!',
    });
    expect(result).toEqual({ accessToken: 'signed-token' });
  });

  it('generates a username from the email when no username is provided', async () => {
    await service.registerPatient({
      email: 'maria.lopez@gmail.com',
      password: 'Password123!',
      firstName: 'María',
      lastName: 'López',
      birthDate: '1990-01-01',
    });

    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ username: 'maria.lopez' }),
      }),
    );
  });

  it('creates a clinic and its first administrator in one transaction', async () => {
    await service.registerClinic({
      name: 'Clínica San José',
      address: 'Av. Central 123, Managua',
      email: 'contacto@clinica.com',
      password: 'Password123!',
    });

    expect(tx.hospital.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Clínica San José',
          code: 'CLINICA-SAN-JOSE',
          email: 'contacto@clinica.com',
        }),
      }),
    );
    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'contacto@clinica.com',
          roleId: 'role-1',
          hospitalId: 'hospital-1',
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'HOSPITAL_SELF_REGISTER' }),
      }),
    );
  });

  it('requires an identifier for patient registration', async () => {
    await expect(
      service.registerPatient({
        password: 'Password123!',
        firstName: 'Juan',
        lastName: 'Pérez',
        birthDate: '1990-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an existing username', async () => {
    tx.user.findUnique.mockResolvedValueOnce({ id: 'existing-user' });

    await expect(
      service.registerPatient({
        username: 'juan.perez',
        password: 'Password123!',
        firstName: 'Juan',
        lastName: 'Pérez',
        birthDate: '1990-01-01',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
