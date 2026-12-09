# Contexto de institución para SUPER_ADMIN

## Estado

Pendiente de decisión. No se modificó la lógica de alcance del backend.

## Situación actual

El usuario con rol `SUPER_ADMIN` no tiene `hospitalId` asignado. Esto es correcto para un
administrador general, pero varias operaciones institucionales requieren una institución:

- Crear una cita: `POST /api/v1/appointments` exige `hospitalId` cuando el actor es
  `SUPER_ADMIN` (`HOSPITAL_REQUIRED`).
- Consultar disponibilidad: `GET /api/v1/appointments/availability` exige `hospitalId`
  para `SUPER_ADMIN`.
- Cargar la configuración de la clínica: el portal usa `user.hospitalId`; sin valor,
  `ClinicSettings` muestra “Tu usuario no tiene una clínica asignada.”
- Filtrar profesionales por institución: el listado sin `hospitalId` devuelve todas las
  instituciones para `SUPER_ADMIN`.

El formulario institucional de nueva cita ya muestra un aviso cuando detecta este caso y
no permite enviar la solicitud.

## Workaround actual

Usar una cuenta institucional de la clínica de prueba creada por `seed-demo`:

- `prueba.admin` (`INSTITUTION_ADMIN`)
- `prueba.recepcion` (`RECEPTIONIST`)
- `prueba.doctor` y `prueba.doctor2` (`DOCTOR`)

La contraseña es la definida en `SEED_DEMO_PASSWORD` o `SEED_ADMIN_PASSWORD`.

La clínica de prueba (`CLINICA-TEST`) incluye profesionales, horarios, pacientes y citas
de hoy, ayer y mañana para validar el flujo completo.

## Opciones propuestas

1. Asignar un `hospitalId` por defecto al `SUPER_ADMIN` para operaciones institucionales.
2. Agregar un selector de clínica en el portal administrativo y enviar el `hospitalId`
   seleccionado en agenda, citas, personal, reportes y configuración.
3. Permitir que el backend use `actor.hospitalId` como respaldo cuando el `SUPER_ADMIN`
   tenga una institución asignada y no envíe `hospitalId`.

La opción 2 es la más flexible, pero requiere definir el alcance de los listados y la
persistencia de la clínica seleccionada. La opción 3 es la de menor cambio, pero limita al
administrador general a una sola institución.

## Archivos relacionados

- `backend/src/modules/appointments/appointments.service.ts` (`resolveHospitalId`)
- `backend/src/modules/appointments/appointments-availability.controller.ts`
- `vue-project/src/features/clinic/composables/useClinicAppointmentForm.ts`
- `vue-project/src/components/NewClinicAppointmentModal.vue`
- `vue-project/src/views/ClinicSettings.vue`
- `backend/prisma/seed-demo.ts`
