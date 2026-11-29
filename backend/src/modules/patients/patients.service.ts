import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';

const patientSelect = {
  id: true,
  firstName: true,
  middleName: true,
  lastName: true,
  secondLastName: true,
  nationalId: true,
  birthDate: true,
  sex: true,
  phone: true,
  email: true,
  address: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PatientSelect;

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMine(userId: string) {
    const links = await this.prisma.userPatient.findMany({
      where: { userId },
      select: { patient: { select: patientSelect } },
      orderBy: { createdAt: 'asc' },
    });

    if (links.length === 0) {
      throw new ForbiddenException({
        code: 'PATIENT_PROFILE_NOT_FOUND',
        message: 'La cuenta no está vinculada a un registro de paciente',
      });
    }

    return links.map((link) => link.patient);
  }
}
