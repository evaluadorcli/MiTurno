# Modelo de datos — MiTurno

**Fuente de verdad:** `backend/prisma/schema.prisma`  
**Migraciones:** `backend/prisma/migrations/`  
**Diagrama editable:** [`miturno-er.drawio`](miturno-er.drawio)

El modelo del MVP contiene 13 tablas. `notifications` registra los avisos salientes de reagendamiento. `professional_hospitals` permite habilitar o deshabilitar la atención de un profesional en cada hospital. `user_patients` vincula cuentas de acceso con registros de pacientes para el portal de autoservicio. `appointments.hospital_id` se conserva como snapshot histórico del lugar donde se atendió.

## Diagrama ER

```mermaid
erDiagram
  HOSPITALS ||--o{ USERS : emplea
  HOSPITALS ||--o{ PROFESSIONAL_HOSPITALS : habilita
  ROLES ||--o{ USERS : asigna
  USERS ||--o| PROFESSIONALS : perfil
  USERS ||--o{ USER_PATIENTS : autoriza
  USERS ||--o{ APPOINTMENTS : crea
  USERS ||--o{ APPOINTMENT_HISTORY : cambia
  USERS ||--o{ AUDIT_LOGS : genera
  SPECIALTIES ||--o{ PROFESSIONALS : clasifica
  PROFESSIONALS ||--o{ PROFESSIONAL_HOSPITALS : trabaja
  PROFESSIONAL_HOSPITALS ||--o{ SCHEDULES : define
  PROFESSIONAL_HOSPITALS ||--o{ APPOINTMENTS : respalda
  PATIENTS ||--o{ APPOINTMENTS : reserva
  PATIENTS ||--o{ USER_PATIENTS : vincula
  APPOINTMENTS ||--o{ APPOINTMENT_HISTORY : historial
  HOSPITALS ||--o{ NOTIFICATIONS : emite
  APPOINTMENTS ||--o{ NOTIFICATIONS : avisa
```

Las FKs directas adicionales (`hospitals → schedules`, `hospitals → appointments`, `professionals → schedules` y `professionals → appointments`) existen en el esquema, pero se omiten del diagrama para no duplicar líneas.

## Tablas

| Tabla | Propósito |
|---|---|
| `hospitals` | Centros hospitalarios |
| `roles` | Roles del sistema |
| `users` | Cuentas de acceso |
| `patients` | Datos de identificación de pacientes |
| `user_patients` | Vínculo entre cuentas y pacientes autorizados |
| `specialties` | Catálogo de especialidades |
| `professionals` | Profesionales médicos |
| `professional_hospitals` | Asignaciones habilitadas profesional-hospital |
| `schedules` | Disponibilidad horaria por profesional y hospital |
| `appointments` | Citas médicas |
| `appointment_history` | Trazabilidad de estados |
| `notifications` | Avisos salientes por correo y WhatsApp |
| `audit_logs` | Operaciones administrativas y sensibles |

## Relaciones clave

- `professional_hospitals` tiene `UNIQUE (professional_id, hospital_id)` e `is_active`.
- `schedules` y `appointments` referencian la pareja `(professional_id, hospital_id)` contra `professional_hospitals` mediante FK compuesta.
- `schedules` y `appointments` conservan además FKs directas a `professionals` y `hospitals`; el diagrama muestra la ruta de asignación para evitar duplicar líneas.
- `appointments.hospital_id` no se actualiza si el profesional cambia de hospital. Las citas históricas se conservan aunque la asignación se deshabilite.
- Las asignaciones con historial no deben eliminarse; se deshabilitan con `is_active = false`.
- `user_patients` tiene `UNIQUE (user_id, patient_id)` y permite que un usuario `PATIENT` consulte las citas de uno o varios pacientes vinculados.
- `patients.is_active` permite desactivar lógicamente un paciente; el borrado físico solo se permite sin citas registradas.
- `hospitals.email` es el correo oficial usado como remitente de notificaciones.
- `notifications` guarda el canal, destinatario, estado y error de cada intento de envío.

## Normalización

- 1FN: columnas atómicas. `audit_logs.metadata` es `JSONB` por diseño para auditoría; es la única excepción deliberada.
- 2FN: todas las tablas tienen PK UUID simple, sin dependencias parciales.
- 3FN/BCNF: no hay dependencias transitivas entre atributos. La relación profesional-hospital se resolvió con `professional_hospitals` en lugar de duplicar `hospital_id` en `professionals`.
- `appointments.hospital_id` es una denormalización histórica intencional; no se usa como fuente del hospital actual del profesional.

## Cómo abrir el diagrama

1. Abrir [diagrams.net](https://app.diagrams.net/) o draw.io.
2. Seleccionar **File → Open** y abrir `docs/database/miturno-er.drawio`.
3. El archivo es XML editable; los cambios visuales no modifican el esquema real.

## Mantenimiento

Cada cambio de esquema debe actualizar, en el mismo cambio lógico:

1. `backend/prisma/schema.prisma`.
2. Una migración nueva en `backend/prisma/migrations/`.
3. `SPEC.md` si cambia una regla o relación.
4. Este documento y `miturno-er.drawio` si cambia el diagrama.
