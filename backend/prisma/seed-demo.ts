import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const HOSPITAL_ID = '11111111-1111-4111-8111-111111111111';
const ADMIN_USER_ID = '22222222-2222-4222-8222-222222222221';
const RECEPTION_USER_ID = '22222222-2222-4222-8222-222222222222';
const DOCTOR_ONE_USER_ID = '22222222-2222-4222-8222-222222222223';
const DOCTOR_TWO_USER_ID = '22222222-2222-4222-8222-222222222224';
const PROFESSIONAL_ONE_ID = '33333333-3333-4333-8333-333333333331';
const PROFESSIONAL_TWO_ID = '33333333-3333-4333-8333-333333333332';
const PATIENT_ONE_ID = '44444444-4444-4444-8444-444444444441';
const PATIENT_TWO_ID = '44444444-4444-4444-8444-444444444442';
const PATIENT_THREE_ID = '44444444-4444-4444-8444-444444444443';
const PATIENT_USER_ID = '22222222-2222-4222-8222-222222222225';

const TEST_HOSPITAL_ID = '11111111-1111-4111-8111-111111111112';
const TEST_ADMIN_USER_ID = '22222222-2222-4222-8222-222222222231';
const TEST_RECEPTION_USER_ID = '22222222-2222-4222-8222-222222222232';
const TEST_DOCTOR_ONE_USER_ID = '22222222-2222-4222-8222-222222222233';
const TEST_DOCTOR_TWO_USER_ID = '22222222-2222-4222-8222-222222222234';
const TEST_PROFESSIONAL_ONE_ID = '33333333-3333-4333-8333-333333333341';
const TEST_PROFESSIONAL_TWO_ID = '33333333-3333-4333-8333-333333333342';
const TEST_PATIENT_ONE_ID = '44444444-4444-4444-8444-444444444451';
const TEST_PATIENT_TWO_ID = '44444444-4444-4444-8444-444444444452';
const TEST_PATIENT_THREE_ID = '44444444-4444-4444-8444-444444444453';

function at(hours: number, minutes: number, dayOffset = 0): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const date = new Date(`${values.year}-${values.month}-${values.day}T00:00:00.000-06:00`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return new Date(date.getTime() + (hours * 60 + minutes) * 60_000);
}

function timeAt(hours: number, minutes: number): Date {
  return new Date(Date.UTC(1970, 0, 1, hours, minutes));
}

async function main(): Promise<void> {
  const password = process.env.SEED_DEMO_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD;

  if (!password) {
    throw new Error(
      'Define SEED_DEMO_PASSWORD o SEED_ADMIN_PASSWORD para crear los usuarios de demostración.',
    );
  }

  const passwordHash = await argon2.hash(password);

  const [adminRole, receptionRole, doctorRole, patientRole] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { name: 'INSTITUTION_ADMIN' } }),
    prisma.role.findUniqueOrThrow({ where: { name: 'RECEPTIONIST' } }),
    prisma.role.findUniqueOrThrow({ where: { name: 'DOCTOR' } }),
    prisma.role.findUniqueOrThrow({ where: { name: 'PATIENT' } }),
  ]);

  const [cardiology, generalMedicine, pediatrics] = await Promise.all([
    prisma.specialty.findUniqueOrThrow({ where: { name: 'Cardiología' } }),
    prisma.specialty.findUniqueOrThrow({ where: { name: 'Medicina General' } }),
    prisma.specialty.findUniqueOrThrow({ where: { name: 'Pediatría' } }),
  ]);

  const hospital = await prisma.hospital.upsert({
    where: { code: 'HCM-DEMO' },
    update: {
      name: 'Hospital Demo MiTurno',
      address: 'Dirección de demostración, Managua',
      phone: '+505 0000-0000',
      isActive: true,
    },
    create: {
      id: HOSPITAL_ID,
      name: 'Hospital Demo MiTurno',
      code: 'HCM-DEMO',
      address: 'Dirección de demostración, Managua',
      phone: '+505 0000-0000',
    },
  });

  const clinicAdmin = await prisma.user.upsert({
    where: { username: 'clinica.admin' },
    update: {
      email: 'clinica.admin@hospital.example',
      passwordHash,
      roleId: adminRole.id,
      hospitalId: hospital.id,
      isActive: true,
    },
    create: {
      id: ADMIN_USER_ID,
      username: 'clinica.admin',
      email: 'clinica.admin@hospital.example',
      passwordHash,
      roleId: adminRole.id,
      hospitalId: hospital.id,
    },
  });

  await prisma.user.upsert({
    where: { username: 'recepcion.demo' },
    update: {
      email: 'recepcion.demo@hospital.example',
      passwordHash,
      roleId: receptionRole.id,
      hospitalId: hospital.id,
      isActive: true,
    },
    create: {
      id: RECEPTION_USER_ID,
      username: 'recepcion.demo',
      email: 'recepcion.demo@hospital.example',
      passwordHash,
      roleId: receptionRole.id,
      hospitalId: hospital.id,
    },
  });

  const doctorOneUser = await prisma.user.upsert({
    where: { username: 'doctor.roberto' },
    update: {
      email: 'roberto.gomez@hospital.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: hospital.id,
      isActive: true,
    },
    create: {
      id: DOCTOR_ONE_USER_ID,
      username: 'doctor.roberto',
      email: 'roberto.gomez@hospital.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: hospital.id,
    },
  });

  const doctorTwoUser = await prisma.user.upsert({
    where: { username: 'doctor.sofia' },
    update: {
      email: 'sofia.martinez@hospital.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: hospital.id,
      isActive: true,
    },
    create: {
      id: DOCTOR_TWO_USER_ID,
      username: 'doctor.sofia',
      email: 'sofia.martinez@hospital.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: hospital.id,
    },
  });

  const professionalOne = await prisma.professional.upsert({
    where: { userId: doctorOneUser.id },
    update: {
      specialtyId: cardiology.id,
      firstName: 'Roberto',
      lastName: 'Gómez',
      isActive: true,
    },
    create: {
      id: PROFESSIONAL_ONE_ID,
      userId: doctorOneUser.id,
      specialtyId: cardiology.id,
      firstName: 'Roberto',
      lastName: 'Gómez',
      licenseNumber: 'DEMO-MINSA-0001',
    },
  });

  const professionalTwo = await prisma.professional.upsert({
    where: { userId: doctorTwoUser.id },
    update: {
      specialtyId: generalMedicine.id,
      firstName: 'Sofía',
      lastName: 'Martínez',
      isActive: true,
    },
    create: {
      id: PROFESSIONAL_TWO_ID,
      userId: doctorTwoUser.id,
      specialtyId: generalMedicine.id,
      firstName: 'Sofía',
      lastName: 'Martínez',
      licenseNumber: 'DEMO-MINSA-0002',
    },
  });

  for (const professional of [professionalOne, professionalTwo]) {
    await prisma.professionalHospital.upsert({
      where: {
        professionalId_hospitalId: {
          professionalId: professional.id,
          hospitalId: hospital.id,
        },
      },
      update: { isActive: true },
      create: {
        professionalId: professional.id,
        hospitalId: hospital.id,
      },
    });

    await prisma.schedule.deleteMany({
      where: { professionalId: professional.id, hospitalId: hospital.id },
    });

    await prisma.schedule.createMany({
      data: Array.from({ length: 7 }, (_, index) => index + 1).flatMap(
        (dayOfWeek) => [
          {
            professionalId: professional.id,
            hospitalId: hospital.id,
            dayOfWeek,
            startTime: timeAt(8, 0),
            endTime: timeAt(12, 0),
            slotDurationMinutes: 30,
          },
          {
            professionalId: professional.id,
            hospitalId: hospital.id,
            dayOfWeek,
            startTime: timeAt(13, 0),
            endTime: timeAt(17, 0),
            slotDurationMinutes: 30,
          },
        ],
      ),
    });
  }

  const patients = [
    {
      id: PATIENT_ONE_ID,
      firstName: 'María',
      lastName: 'González',
      nationalId: 'DEMO-0001',
      phone: '+505 0000-0001',
      birthDate: new Date('1992-05-28'),
    },
    {
      id: PATIENT_TWO_ID,
      firstName: 'Juan',
      lastName: 'Pérez',
      nationalId: 'DEMO-0002',
      phone: '+505 0000-0002',
      birthDate: new Date('1985-11-22'),
    },
    {
      id: PATIENT_THREE_ID,
      firstName: 'Lucía',
      lastName: 'Torres',
      nationalId: 'DEMO-0003',
      phone: '+505 0000-0003',
      birthDate: new Date('1998-07-03'),
    },
  ];

  for (const patient of patients) {
    await prisma.patient.upsert({
      where: { id: patient.id },
      update: {
        firstName: patient.firstName,
        lastName: patient.lastName,
        nationalId: patient.nationalId,
        phone: patient.phone,
        birthDate: patient.birthDate,
      },
      create: patient,
    });
  }

  const patientUser = await prisma.user.upsert({
    where: { username: 'paciente.demo' },
    update: {
      email: 'paciente.demo@example.com',
      passwordHash,
      roleId: patientRole.id,
      isActive: true,
    },
    create: {
      id: PATIENT_USER_ID,
      username: 'paciente.demo',
      email: 'paciente.demo@example.com',
      passwordHash,
      roleId: patientRole.id,
    },
  });

  for (const patientId of [PATIENT_ONE_ID, PATIENT_TWO_ID]) {
    await prisma.userPatient.upsert({
      where: {
        userId_patientId: {
          userId: patientUser.id,
          patientId,
        },
      },
      update: {},
      create: {
        userId: patientUser.id,
        patientId,
      },
    });
  }

  const appointments = [
    {
      id: '55555555-5555-4555-8555-555555555551',
      patientId: PATIENT_ONE_ID,
      professionalId: professionalOne.id,
      startsAt: at(8, 0),
      status: 'CONFIRMED',
      reason: 'Control de presión arterial',
    },
    {
      id: '55555555-5555-4555-8555-555555555552',
      patientId: PATIENT_TWO_ID,
      professionalId: professionalTwo.id,
      startsAt: at(9, 0),
      status: 'IN_PROGRESS',
      reason: 'Consulta general',
    },
    {
      id: '55555555-5555-4555-8555-555555555553',
      patientId: PATIENT_THREE_ID,
      professionalId: professionalOne.id,
      startsAt: at(10, 0),
      status: 'PENDING',
      reason: 'Dolor en el pecho',
    },
    {
      id: '55555555-5555-4555-8555-555555555554',
      patientId: PATIENT_ONE_ID,
      professionalId: professionalTwo.id,
      startsAt: at(11, 0),
      status: 'SCHEDULED',
      reason: 'Seguimiento de tratamiento',
    },
    {
      id: '55555555-5555-4555-8555-555555555555',
      patientId: PATIENT_TWO_ID,
      professionalId: professionalOne.id,
      startsAt: at(11, 30),
      status: 'COMPLETED',
      reason: 'Electrocardiograma',
    },
    {
      id: '55555555-5555-4555-8555-555555555556',
      patientId: PATIENT_THREE_ID,
      professionalId: professionalTwo.id,
      startsAt: at(14, 0),
      status: 'CANCELLED',
      reason: 'Consulta general',
    },
    {
      id: '55555555-5555-4555-8555-555555555557',
      patientId: PATIENT_ONE_ID,
      professionalId: professionalOne.id,
      startsAt: at(9, 30, 1),
      status: 'CONFIRMED',
      reason: 'Control cardiológico',
    },
    {
      id: '55555555-5555-4555-8555-555555555558',
      patientId: PATIENT_TWO_ID,
      professionalId: professionalTwo.id,
      startsAt: at(9, 0, -1),
      status: 'COMPLETED',
      reason: 'Consulta general',
    },
  ];

  for (const appointment of appointments) {
    const endsAt = new Date(appointment.startsAt.getTime() + 30 * 60_000);

    await prisma.appointment.upsert({
      where: { id: appointment.id },
      update: {
        patientId: appointment.patientId,
        professionalId: appointment.professionalId,
        hospitalId: hospital.id,
        createdById: clinicAdmin.id,
        startsAt: appointment.startsAt,
        endsAt,
        status: appointment.status,
        reason: appointment.reason,
      },
      create: {
        id: appointment.id,
        patientId: appointment.patientId,
        professionalId: appointment.professionalId,
        hospitalId: hospital.id,
        createdById: clinicAdmin.id,
        startsAt: appointment.startsAt,
        endsAt,
        status: appointment.status,
        reason: appointment.reason,
      },
    });
  }


  const testHospital = await prisma.hospital.upsert({
    where: { code: 'CLINICA-TEST' },
    update: {
      name: 'Clínica de Prueba MiTurno',
      address: 'Barrio de prueba, Managua',
      phone: '+505 0000-1000',
      email: 'contacto@clinica-prueba.example',
      isActive: true,
    },
    create: {
      id: TEST_HOSPITAL_ID,
      name: 'Clínica de Prueba MiTurno',
      code: 'CLINICA-TEST',
      address: 'Barrio de prueba, Managua',
      phone: '+505 0000-1000',
      email: 'contacto@clinica-prueba.example',
    },
  });

  const testAdmin = await prisma.user.upsert({
    where: { username: 'prueba.admin' },
    update: {
      email: 'prueba.admin@test.example',
      passwordHash,
      roleId: adminRole.id,
      hospitalId: testHospital.id,
      isActive: true,
    },
    create: {
      id: TEST_ADMIN_USER_ID,
      username: 'prueba.admin',
      email: 'prueba.admin@test.example',
      passwordHash,
      roleId: adminRole.id,
      hospitalId: testHospital.id,
    },
  });

  await prisma.user.upsert({
    where: { username: 'prueba.recepcion' },
    update: {
      email: 'prueba.recepcion@test.example',
      passwordHash,
      roleId: receptionRole.id,
      hospitalId: testHospital.id,
      isActive: true,
    },
    create: {
      id: TEST_RECEPTION_USER_ID,
      username: 'prueba.recepcion',
      email: 'prueba.recepcion@test.example',
      passwordHash,
      roleId: receptionRole.id,
      hospitalId: testHospital.id,
    },
  });

  const testDoctorOneUser = await prisma.user.upsert({
    where: { username: 'prueba.doctor' },
    update: {
      email: 'prueba.doctor@test.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: testHospital.id,
      isActive: true,
    },
    create: {
      id: TEST_DOCTOR_ONE_USER_ID,
      username: 'prueba.doctor',
      email: 'prueba.doctor@test.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: testHospital.id,
    },
  });

  const testDoctorTwoUser = await prisma.user.upsert({
    where: { username: 'prueba.doctor2' },
    update: {
      email: 'prueba.doctor2@test.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: testHospital.id,
      isActive: true,
    },
    create: {
      id: TEST_DOCTOR_TWO_USER_ID,
      username: 'prueba.doctor2',
      email: 'prueba.doctor2@test.example',
      passwordHash,
      roleId: doctorRole.id,
      hospitalId: testHospital.id,
    },
  });

  const testProfessionalOne = await prisma.professional.upsert({
    where: { userId: testDoctorOneUser.id },
    update: {
      specialtyId: cardiology.id,
      firstName: 'Laura',
      lastName: 'Mendoza',
      isActive: true,
    },
    create: {
      id: TEST_PROFESSIONAL_ONE_ID,
      userId: testDoctorOneUser.id,
      specialtyId: cardiology.id,
      firstName: 'Laura',
      lastName: 'Mendoza',
      licenseNumber: 'TEST-MINSA-0001',
    },
  });

  const testProfessionalTwo = await prisma.professional.upsert({
    where: { userId: testDoctorTwoUser.id },
    update: {
      specialtyId: pediatrics.id,
      firstName: 'Diego',
      lastName: 'Herrera',
      isActive: true,
    },
    create: {
      id: TEST_PROFESSIONAL_TWO_ID,
      userId: testDoctorTwoUser.id,
      specialtyId: pediatrics.id,
      firstName: 'Diego',
      lastName: 'Herrera',
      licenseNumber: 'TEST-MINSA-0002',
    },
  });

  for (const professional of [testProfessionalOne, testProfessionalTwo]) {
    await prisma.professionalHospital.upsert({
      where: {
        professionalId_hospitalId: {
          professionalId: professional.id,
          hospitalId: testHospital.id,
        },
      },
      update: { isActive: true },
      create: {
        professionalId: professional.id,
        hospitalId: testHospital.id,
      },
    });

    await prisma.schedule.deleteMany({
      where: { professionalId: professional.id, hospitalId: testHospital.id },
    });

    await prisma.schedule.createMany({
      data: Array.from({ length: 7 }, (_, index) => index + 1).flatMap(
        (dayOfWeek) => [
          {
            professionalId: professional.id,
            hospitalId: testHospital.id,
            dayOfWeek,
            startTime: timeAt(8, 0),
            endTime: timeAt(12, 0),
            slotDurationMinutes: 30,
          },
          {
            professionalId: professional.id,
            hospitalId: testHospital.id,
            dayOfWeek,
            startTime: timeAt(13, 0),
            endTime: timeAt(17, 0),
            slotDurationMinutes: 30,
          },
        ],
      ),
    });
  }

  const testPatients = [
    {
      id: TEST_PATIENT_ONE_ID,
      firstName: 'Ana',
      lastName: 'Rojas',
      nationalId: 'TEST-0001',
      phone: '+505 0000-1001',
      birthDate: new Date('1990-02-14'),
    },
    {
      id: TEST_PATIENT_TWO_ID,
      firstName: 'Carlos',
      lastName: 'López',
      nationalId: 'TEST-0002',
      phone: '+505 0000-1002',
      birthDate: new Date('1988-06-09'),
    },
    {
      id: TEST_PATIENT_THREE_ID,
      firstName: 'Sofía',
      lastName: 'Ramírez',
      nationalId: 'TEST-0003',
      phone: '+505 0000-1003',
      birthDate: new Date('2015-10-21'),
    },
  ];

  for (const patient of testPatients) {
    await prisma.patient.upsert({
      where: { id: patient.id },
      update: {
        firstName: patient.firstName,
        lastName: patient.lastName,
        nationalId: patient.nationalId,
        phone: patient.phone,
        birthDate: patient.birthDate,
      },
      create: patient,
    });
  }

  const testAppointments = [
    {
      id: '55555555-5555-4555-8555-555555555561',
      patientId: TEST_PATIENT_ONE_ID,
      professionalId: testProfessionalOne.id,
      startsAt: at(8, 30),
      status: 'CONFIRMED',
      reason: 'Control de presión arterial',
    },
    {
      id: '55555555-5555-4555-8555-555555555562',
      patientId: TEST_PATIENT_TWO_ID,
      professionalId: testProfessionalTwo.id,
      startsAt: at(9, 30),
      status: 'PENDING',
      reason: 'Consulta pediátrica',
    },
    {
      id: '55555555-5555-4555-8555-555555555563',
      patientId: TEST_PATIENT_THREE_ID,
      professionalId: testProfessionalTwo.id,
      startsAt: at(10, 30),
      status: 'COMPLETED',
      reason: 'Control de crecimiento',
    },
    {
      id: '55555555-5555-4555-8555-555555555564',
      patientId: TEST_PATIENT_ONE_ID,
      professionalId: testProfessionalOne.id,
      startsAt: at(11, 30),
      status: 'NO_SHOW',
      reason: 'Seguimiento cardiológico',
    },
    {
      id: '55555555-5555-4555-8555-555555555565',
      patientId: TEST_PATIENT_TWO_ID,
      professionalId: testProfessionalOne.id,
      startsAt: at(9, 0, 1),
      status: 'SCHEDULED',
      reason: 'Evaluación cardiovascular',
    },
    {
      id: '55555555-5555-4555-8555-555555555566',
      patientId: TEST_PATIENT_THREE_ID,
      professionalId: testProfessionalTwo.id,
      startsAt: at(10, 0, -1),
      status: 'CANCELLED',
      reason: 'Consulta pediátrica',
    },
  ];

  for (const appointment of testAppointments) {
    const endsAt = new Date(appointment.startsAt.getTime() + 30 * 60_000);

    await prisma.appointment.upsert({
      where: { id: appointment.id },
      update: {
        patientId: appointment.patientId,
        professionalId: appointment.professionalId,
        hospitalId: testHospital.id,
        createdById: testAdmin.id,
        startsAt: appointment.startsAt,
        endsAt,
        status: appointment.status,
        reason: appointment.reason,
      },
      create: {
        id: appointment.id,
        patientId: appointment.patientId,
        professionalId: appointment.professionalId,
        hospitalId: testHospital.id,
        createdById: testAdmin.id,
        startsAt: appointment.startsAt,
        endsAt,
        status: appointment.status,
        reason: appointment.reason,
      },
    });
  }

  console.log('Datos de demostración creados o actualizados.');

  console.log(`Hospital: ${hospital.name} (${hospital.code})`);
  console.log(
    'Usuarios: clinica.admin, recepcion.demo, doctor.roberto, doctor.sofia, paciente.demo',
  );
  console.log(
    'El usuario paciente.demo está vinculado a los pacientes María González y Juan Pérez.',
  );
  console.log(
    'Horarios: todos los días, 08:00-12:00 y 13:00-17:00 (turnos de 30 minutos)',
  );
  console.log(`Clínica de prueba: ${testHospital.name} (${testHospital.code})`);
  console.log(
    'Usuarios de prueba: prueba.admin, prueba.recepcion, prueba.doctor, prueba.doctor2',
  );
  console.log(
    'La clínica de prueba incluye pacientes TEST-0001 a TEST-0003 y citas de hoy, ayer y mañana.',
  );
  console.log('La contraseña es la indicada en SEED_DEMO_PASSWORD o SEED_ADMIN_PASSWORD.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
