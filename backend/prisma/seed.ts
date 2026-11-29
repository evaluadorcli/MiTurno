import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const roles = [
  { name: 'SUPER_ADMIN', description: 'Administrador general del sistema' },
  { name: 'INSTITUTION_ADMIN', description: 'Administrador de una institución' },
  { name: 'RECEPTIONIST', description: 'Personal de recepción' },
  { name: 'DOCTOR', description: 'Profesional médico' },
  { name: 'PATIENT', description: 'Paciente' },
];

const specialties = [
  'Medicina General',
  'Pediatría',
  'Ginecología',
  'Cardiología',
  'Dermatología',
];

async function main(): Promise<void> {
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  for (const name of specialties) {
    await prisma.specialty.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const username = process.env.SEED_ADMIN_USERNAME?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (username && password) {
    const superAdminRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'SUPER_ADMIN' },
    });
    const passwordHash = await argon2.hash(password);

    await prisma.user.upsert({
      where: { username },
      update: { passwordHash, roleId: superAdminRole.id, isActive: true },
      create: {
        username,
        passwordHash,
        roleId: superAdminRole.id,
        isActive: true,
      },
    });
    console.log(`Administrador general "${username}" creado o actualizado.`);
  } else {
    console.log(
      'SEED_ADMIN_USERNAME/SEED_ADMIN_PASSWORD no definidos; no se creó administrador.',
    );
  }

  const patientUsername = process.env.SEED_PATIENT_USERNAME?.trim();
  const patientPassword = process.env.SEED_PATIENT_PASSWORD;

  if (patientUsername && patientPassword) {
    const patientRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'PATIENT' },
    });
    const passwordHash = await argon2.hash(patientPassword);
    const patientEmail = process.env.SEED_PATIENT_EMAIL?.trim() || null;

    const user = await prisma.user.upsert({
      where: { username: patientUsername },
      update: { passwordHash, roleId: patientRole.id, isActive: true },
      create: {
        username: patientUsername,
        email: patientEmail,
        passwordHash,
        roleId: patientRole.id,
        isActive: true,
      },
    });

    const existingLink = await prisma.userPatient.findFirst({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!existingLink) {
      const patient = await prisma.patient.create({
        data: {
          firstName: process.env.SEED_PATIENT_FIRST_NAME?.trim() || 'Paciente',
          lastName: process.env.SEED_PATIENT_LAST_NAME?.trim() || 'Portal',
          birthDate: new Date('1990-01-01'),
          email: patientEmail,
        },
      });

      await prisma.userPatient.create({
        data: { userId: user.id, patientId: patient.id },
      });
    }

    console.log(`Paciente de portal "${patientUsername}" creado o actualizado.`);
  } else {
    console.log(
      'SEED_PATIENT_USERNAME/SEED_PATIENT_PASSWORD no definidos; no se creó paciente de portal.',
    );
  }

  console.log(`Roles: ${roles.length}. Especialidades: ${specialties.length}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
