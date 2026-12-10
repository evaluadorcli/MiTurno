
# MiTurno — Functional and Technical Specification

**Versión:** 1.1  
**Estado:** Especificación objetivo propuesta  
**Idioma de interfaz:** Español  
**Zona horaria:** America/Managua

## 1. Objetivo del sistema

MiTurno permite administrar el registro de pacientes, la programación de citas y las operaciones administrativas de hospitales públicos.

El sistema debe proporcionar:

- Registro y consulta de pacientes.
- Administración de profesionales médicos.
- Gestión de especialidades.
- Configuración de horarios de atención.
- Programación y cancelación de citas.
- Consulta del historial de citas.
- Administración de usuarios y permisos.
- Notificación de reagendamiento por correo y WhatsApp.
- Auditoría de operaciones relevantes.

## 2. Actores del sistema

### SUPER_ADMIN

Responsable de la administración general del sistema.

Permisos:

- Gestionar usuarios.
- Asignar roles.
- Administrar hospitales.
- Configurar especialidades.
- Consultar auditorías.

### INSTITUTION_ADMIN

Responsable de la administración de una institución.

Permisos:

- Administrar el perfil de su institución.
- Gestionar especialistas y agendas de su institución.
- Consultar citas y reportes institucionales.
- Gestionar usuarios institucionales autorizados.

No puede acceder a otras instituciones ni modificar configuraciones globales.

### RECEPTIONIST

Personal encargado de la atención administrativa.

Permisos:

- Registrar pacientes.
- Consultar pacientes.
- Programar citas.
- Reprogramar citas.
- Cancelar citas según sus permisos.
- Consultar disponibilidad médica.

### DOCTOR

Profesional médico.

Permisos:

- Consultar sus citas.
- Consultar información de pacientes autorizada para su atención.
- Consultar su agenda.
- Actualizar el estado de atención de sus citas.

### PATIENT

Usuario paciente con acceso al portal de autoservicio.

Permisos:

- Consultar sus propias citas.
- Solicitar citas.
- Consultar su información personal.
- Actualizar la información personal de los pacientes vinculados a su cuenta.
- Cancelar y reprogramar sus propias citas según las reglas configuradas.

El acceso del paciente requiere una cuenta de usuario con rol `PATIENT` vinculada a uno o más registros de `patients` mediante `user_patients`. Una misma cuenta puede gestionar varios pacientes (por ejemplo, un tutor).

## 3. Modelo de base de datos

Este modelo corresponde al alcance del MVP definido en `PRD.md` §10, ampliado con la tabla `notifications` aprobada para el aviso de reagendamiento: 13 tablas.

Quedan diferidos a fases posteriores (P1/P2): servicios clínicos, ubicaciones geográficas, expedientes clínicos, lista de espera y reportes avanzados. El resumen mensual de citas (`GET /appointments/summary`) se calcula sobre las tablas existentes y no requiere tablas nuevas. No deben crearse tablas para funcionalidades diferidas hasta que se apruebe formalmente su incorporación al esquema.

### 3.1 Tabla: hospitals

Representa los centros hospitalarios.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(150) | NOT NULL |
| code | VARCHAR(30) | UNIQUE |
| address | TEXT | NOT NULL |
| phone | VARCHAR(30) | NULL |
| email | VARCHAR(150) | NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

### 3.2 Tabla: roles

Define los roles del sistema.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(50) | UNIQUE |
| description | TEXT | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

Roles iniciales:

- SUPER_ADMIN
- INSTITUTION_ADMIN
- RECEPTIONIST
- DOCTOR
- PATIENT

Correspondencia con los actores descritos en `PRD.md` §3:

| Rol | Actor |
|---|---|
| SUPER_ADMIN | Administrador general |
| INSTITUTION_ADMIN | Administrador institucional |
| RECEPTIONIST | Personal de recepción |
| DOCTOR | Médico |
| PATIENT | Paciente |

Los permisos deben verificarse en el backend. El nombre del rol por sí solo no sustituye las comprobaciones de autorización. Este conjunto de roles es el canónico y debe coincidir con `SECURITY.md` §5.

### 3.3 Tabla: users

Representa las cuentas de acceso.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| hospital_id | UUID | FK, NULL según política |
| role_id | UUID | FK |
| email | VARCHAR(150) | UNIQUE, NULL permitido |
| username | VARCHAR(80) | UNIQUE |
| password_hash | TEXT | NOT NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| last_login_at | TIMESTAMPTZ | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- Nunca almacenar contraseñas en texto plano.
- El correo puede ser opcional si el mecanismo de identificación utiliza otro identificador.
- Un usuario desactivado no puede autenticarse.
- No eliminar usuarios que tengan registros históricos asociados.

### 3.4 Tabla: patients

Contiene los datos de identificación de los pacientes.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| first_name | VARCHAR(100) | NOT NULL |
| middle_name | VARCHAR(100) | NULL |
| last_name | VARCHAR(100) | NOT NULL |
| second_last_name | VARCHAR(100) | NULL |
| national_id | VARCHAR(30) | NULL |
| birth_date | DATE | NOT NULL |
| sex | VARCHAR(20) | NULL |
| phone | VARCHAR(30) | NULL |
| email | VARCHAR(150) | NULL |
| address | TEXT | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- El identificador nacional no debe ser obligatorio para pacientes que no puedan proporcionarlo.
- Si existe, su unicidad debe aplicarse según la política de identificación establecida.
- No utilizar el nombre como identificador único.
- No duplicar datos del paciente en la tabla de citas.
- Los datos personales deben tener controles de acceso.
- `is_active` permite desactivar lógicamente un paciente sin perder su historial de citas.
- El borrado físico solo se permite cuando el paciente no tiene citas registradas.

### 3.4.1 Tabla: user_patients

Vincula cuentas de acceso con registros de pacientes. Permite que un usuario `PATIENT` consulte las citas y los datos de uno o varios pacientes vinculados.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK users |
| patient_id | UUID | FK patients |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Restricciones:

- UNIQUE (user_id, patient_id).
- No duplicar el mismo vínculo.

Reglas:

- Un usuario puede estar vinculado a varios pacientes.
- Un paciente puede estar vinculado a varias cuentas autorizadas.
- Las citas visibles para un usuario `PATIENT` son únicamente las de sus pacientes vinculados.
- El usuario `PATIENT` puede actualizar los datos personales y de contacto de los pacientes vinculados, pero no puede activarlos ni desactivarlos.
- La cancelación y reprogramación se limitan a citas activas de los pacientes vinculados.
- No eliminar vínculos con historial de citas; deshabilitarlos o conservarlos.

### 3.5 Tabla: specialties

Representa las especialidades médicas.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(100) | UNIQUE |
| description | TEXT | NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL |

Ejemplos:

- Medicina General.
- Pediatría.
- Ginecología.
- Cardiología.
- Dermatología.

La lista definitiva dependerá de las especialidades disponibles en cada hospital.

### 3.6 Tabla: professionals

Representa a los profesionales médicos.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK, UNIQUE |
| specialty_id | UUID | FK |
| first_name | VARCHAR(100) | NOT NULL |
| last_name | VARCHAR(100) | NOT NULL |
| license_number | VARCHAR(50) | UNIQUE |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- Un profesional puede estar habilitado en uno o varios hospitales mediante `professional_hospitals`.
- Un profesional tiene una especialidad principal en esta versión.
- Un profesional puede tener una cuenta de acceso asociada.
- No todos los profesionales necesitan utilizar directamente el sistema.

### 3.7 Tabla: professional_hospitals

Define las asignaciones habilitadas entre profesionales y hospitales.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| professional_id | UUID | FK |
| hospital_id | UUID | FK |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Restricciones:

- UNIQUE (professional_id, hospital_id).
- Un profesional no puede tener dos asignaciones al mismo hospital.

Reglas:

- Un profesional puede trabajar en varios hospitales.
- La asignación puede habilitarse o deshabilitarse con `is_active`.
- No eliminar asignaciones con historial; deshabilitarlas.
- Un horario solo puede pertenecer a una asignación profesional-hospital.
- Una cita conserva el hospital donde se atendió, aunque la asignación se deshabilite después.

### 3.8 Tabla: schedules

Define los horarios de disponibilidad de los profesionales.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| professional_id | UUID | FK |
| hospital_id | UUID | FK |
| day_of_week | SMALLINT | NOT NULL |
| start_time | TIME | NOT NULL |
| end_time | TIME | NOT NULL |
| slot_duration_minutes | INTEGER | NOT NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- day_of_week utiliza ISO 8601: lunes = 1, domingo = 7.
- end_time debe ser posterior a start_time.
- slot_duration_minutes debe ser mayor que cero.
- La pareja (professional_id, hospital_id) debe existir en `professional_hospitals`.
- No permitir intervalos de disponibilidad contradictorios para el mismo profesional.
- Los horarios semanales son plantillas de disponibilidad, no citas confirmadas.
- Las excepciones, vacaciones y cierres extraordinarios deben modelarse mediante una entidad específica cuando se implemente esa funcionalidad.

### 3.9 Tabla: appointments

Es la entidad central del sistema.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| patient_id | UUID | FK |
| professional_id | UUID | FK |
| hospital_id | UUID | FK |
| created_by | UUID | FK users |
| starts_at | TIMESTAMPTZ | NOT NULL |
| ends_at | TIMESTAMPTZ | NOT NULL |
| status | VARCHAR(30) | NOT NULL |
| reason | TEXT | NULL |
| cancellation_reason | TEXT | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Estados permitidos:

- PENDING
- SCHEDULED
- CONFIRMED
- IN_PROGRESS
- COMPLETED
- CANCELLED
- NO_SHOW

Reglas:

- ends_at debe ser posterior a starts_at.
- El paciente debe existir.
- `professional_id` es obligatorio en todos los estados.
- El profesional debe estar activo.
- El hospital debe estar activo.
- La pareja (professional_id, hospital_id) debe existir en `professional_hospitals`.
- `hospital_id` es un snapshot histórico del lugar donde se atendió; no se actualiza automáticamente si el profesional cambia de hospital.
- La asignación profesional-hospital puede deshabilitarse después; las citas históricas se conservan.
- La especialidad del profesional debe corresponder a la configuración de disponibilidad.
- Una cita activa no puede superponerse con otra cita activa del mismo profesional.
- No se puede modificar una cita completada como si fuera una cita pendiente.
- Las cancelaciones deben conservarse en el historial.
- Toda reprogramación debe dejar trazabilidad.
- `CONFIRMED` representa la llegada confirmada del paciente y su paso a la sala de espera; no requiere un estado adicional.
- La confirmación de llegada, el inicio/fin de consulta, la cancelación y la reprogramación generan notificaciones automáticas al paciente y/o al personal según corresponda.
- La reprogramación desde el portal del paciente utiliza los horarios disponibles reales y conserva la duración original de la cita.

Se consideran ocupados los siguientes estados:

- PENDING
- SCHEDULED
- CONFIRMED
- IN_PROGRESS

Los estados CANCELLED, COMPLETED y NO_SHOW no bloquean nuevas reservas.

La política definitiva de transición de estados debe centralizarse en AppointmentService.

Política implementada por el portal institucional:

| Estado actual | Estados destino permitidos |
|---|---|
| PENDING | SCHEDULED, CONFIRMED |
| SCHEDULED | CONFIRMED, NO_SHOW |
| CONFIRMED | IN_PROGRESS, NO_SHOW |
| IN_PROGRESS | COMPLETED, NO_SHOW |
| COMPLETED | — |
| CANCELLED | — |
| NO_SHOW | — |

- La cancelación se realiza mediante `POST /api/v1/appointments/:id/cancel`; no se acepta CANCELLED en la actualización de estado.
- `INSTITUTION_ADMIN` y `RECEPTIONIST` pueden consultar, reprogramar y cancelar citas de su institución.
- `DOCTOR` solo puede actualizar el estado de atención de sus propias citas hacia `IN_PROGRESS`, `COMPLETED` o `NO_SHOW`.
- `SUPER_ADMIN` conserva acceso global.
- Las respuestas de consulta incluyen `createdBy` y el detalle incluye `history.changedBy` para identificar quién registró la cita y quién realizó cada cambio.
- La API devuelve `allowedTransitions` en el detalle para que la interfaz presente únicamente las acciones válidas; la autorización definitiva permanece en el backend.

### 3.10 Tabla: appointment_history

Registra los cambios de estado de una cita.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| appointment_id | UUID | FK |
| changed_by | UUID | FK users |
| previous_status | VARCHAR(30) | NULL |
| new_status | VARCHAR(30) | NOT NULL |
| comment | TEXT | NULL |
| changed_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- Toda transición relevante debe generar un registro.
- No eliminar el historial al cancelar o reprogramar.
- El historial no debe modificarse mediante operaciones ordinarias de usuario.

### 3.11 Tabla: audit_logs

Registra operaciones administrativas y acciones sensibles.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK, NULL |
| action | VARCHAR(100) | NOT NULL |
| entity_type | VARCHAR(80) | NOT NULL |
| entity_id | UUID | NULL |
| metadata | JSONB | NULL |
| ip_address | VARCHAR(45) | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

No guardar contraseñas, tokens, datos clínicos innecesarios ni información sensible en metadata.

### 3.12 Tabla: notifications

Registra los avisos salientes generados por el sistema, incluido el aviso de reagendamiento.

| Campo | Tipo | Restricción |
|---|---|---|
| id | UUID | PK |
| hospital_id | UUID | FK hospitals |
| appointment_id | UUID | FK appointments, NULL |
| channel | VARCHAR(20) | EMAIL, WHATSAPP |
| recipient | VARCHAR(200) | NOT NULL |
| recipient_role | VARCHAR(30) | NOT NULL |
| type | VARCHAR(50) | NOT NULL |
| subject | VARCHAR(200) | NULL |
| body | TEXT | NOT NULL |
| status | VARCHAR(20) | PENDING, SENT, FAILED, SKIPPED |
| error_message | TEXT | NULL |
| sent_at | TIMESTAMPTZ | NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

Reglas:

- Los envíos reales usan SMTP y WhatsApp Cloud API configurados por variables de entorno.
- Sin credenciales configuradas, el registro queda como `SKIPPED`; no se simula un envío exitoso.
- El historial de notificaciones es auditable y no debe exponerse a usuarios no autorizados.
- Solo los roles administrativos y de recepción pueden consultar las notificaciones de su institución.
- Los tipos `APPOINTMENT_RESCHEDULED`, `APPOINTMENT_CANCELLED` y `APPOINTMENT_STATUS_CHANGED` registran los avisos automáticos de gestión de citas.
- Si el canal no está configurado, la notificación queda en estado `SKIPPED`; no se reporta como enviada.

## 4. Relaciones entre entidades

```text
HOSPITALS
  ├── USERS
  ├── PROFESSIONAL_HOSPITALS
  ├── SCHEDULES
  └── APPOINTMENTS

ROLES
  └── USERS

USERS
  ├── PROFESSIONALS
  ├── USER_PATIENTS
  ├── APPOINTMENTS (created_by)
  ├── APPOINTMENT_HISTORY
  └── AUDIT_LOGS

SPECIALTIES
  └── PROFESSIONALS

PATIENTS
  ├── USER_PATIENTS
  └── APPOINTMENTS

PROFESSIONALS
  ├── PROFESSIONAL_HOSPITALS
  ├── SCHEDULES
  └── APPOINTMENTS

PROFESSIONAL_HOSPITALS
  ├── SCHEDULES
  └── APPOINTMENTS

APPOINTMENTS
  └── APPOINTMENT_HISTORY
```

Todas las relaciones deben tener claves foráneas reales en PostgreSQL.

## 5. Restricciones de integridad

### Identificadores

- UUID para todas las claves primarias.
- Claves foráneas UUID.
- Índices para las columnas utilizadas en búsquedas frecuentes.

### Asignaciones profesional-hospital

- `professional_hospitals` es la fuente de verdad para habilitar o deshabilitar la atención de un profesional en un hospital.
- UNIQUE (professional_id, hospital_id).
- `schedules` y `appointments` referencian la pareja (professional_id, hospital_id) contra `professional_hospitals`.
- `appointments.hospital_id` conserva el hospital histórico; la asignación puede deshabilitarse sin alterar citas pasadas.

### Citas

Crear una protección de solapamientos en PostgreSQL mediante una restricción de exclusión GiST.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments
ADD CONSTRAINT appointments_no_overlap
EXCLUDE USING gist (
  professional_id WITH =,
  tstzrange(starts_at, ends_at, '[)') WITH &&
)
WHERE (
  status IN (
    'PENDING',
    'SCHEDULED',
    'CONFIRMED',
    'IN_PROGRESS'
  )
);
```

Esta restricción evita reservas simultáneas para el mismo profesional, incluso ante solicitudes concurrentes.

La instalación y migración de la extensión deben verificarse en el entorno PostgreSQL.

El profesional es obligatorio en todos los estados (`professional_id NOT NULL`), por lo que la restricción de exclusión cubre cualquier cita activa sin excepciones.

Si se necesita impedir también la duplicación de pacientes en un mismo horario, esa regla deberá definirse expresamente y añadirse como una restricción independiente.

## 6. Reglas de negocio

### Registro público de cuentas

1. El paciente puede registrarse con usuario, correo o ambos; si solo indica correo,
   el backend genera un usuario único a partir del correo.
2. El registro de paciente crea cuenta, paciente y vínculo en una sola transacción.
3. La clínica puede registrarse con su nombre, dirección y datos de contacto; el
   código se genera desde el nombre cuando no se envía.
4. El registro de clínica crea la institución y su primer administrador
   institucional en una sola transacción.
5. Las contraseñas se almacenan con hash Argon2 y nunca en texto plano.
6. No se permite duplicar usuario, correo, documento de paciente o código de clínica.
7. El registro público no habilita roles `SUPER_ADMIN`, `RECEPTIONIST` ni `DOCTOR`.
8. La cuenta creada inicia sesión automáticamente al completar el registro.

### Registro de pacientes

1. Validar los campos obligatorios.
2. Normalizar los identificadores.
3. Verificar posibles duplicados.
4. Crear el registro.
5. Registrar la operación de auditoría.

### Programación de citas

1. Recibir el paciente.
2. Recibir el profesional.
3. Recibir el hospital.
4. Recibir la fecha y hora.
5. Validar la disponibilidad.
6. Verificar que el intervalo corresponda al horario permitido.
7. Verificar que el profesional esté activo.
8. Comprobar que no exista solapamiento.
9. Crear la cita mediante una transacción.
10. Registrar el historial inicial.

### Cancelación de citas

1. Verificar los permisos.
2. Verificar el estado actual.
3. Recibir el motivo cuando corresponda.
4. Cambiar el estado a CANCELLED.
5. Registrar el historial.
6. Liberar el horario.

### Reprogramación

La reprogramación debe conservar la identidad de la cita.

Debe registrar:

- Fecha y hora anteriores.
- Fecha y hora nuevas.
- Usuario responsable.
- Momento del cambio.

Debe ejecutarse de forma transaccional.

La reprogramación del portal del paciente debe validar la nueva fecha contra la disponibilidad real del profesional y la clínica, y registrar el aviso correspondiente en `notifications`.

### Reserva de citas desde el portal del paciente

1. El usuario `PATIENT` solo puede reservar para pacientes vinculados mediante `user_patients`.
2. La clínica y el profesional deben estar activos, y la asignación `professional_hospitals` debe estar habilitada.
3. El inicio de la cita debe estar en el futuro, dentro de un horario activo de `schedules` y alineado con `slot_duration_minutes`.
4. El fin de la cita se calcula en el backend a partir de la duración del turno.
5. La cita se crea con estado `SCHEDULED` dentro de una transacción y registra su historial inicial en `appointment_history`.
6. La restricción de exclusión `appointments_no_overlap` sigue siendo la protección final ante solicitudes concurrentes.
7. La cita conserva `hospital_id` como snapshot histórico del lugar donde se atenderá.

## 7. API REST

Prefijo obligatorio:

`/api/v1`

Endpoints iniciales:

### Autenticación

```text
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me
POST /api/v1/auth/register/patient
POST /api/v1/auth/register/clinic
```

El registro público acepta correo electrónico (incluido Gmail) o nombre de usuario
normal como identificador de acceso. No se integra OAuth de Google en esta fase.

- `register/patient` crea en una transacción la cuenta `PATIENT`, el registro de
  `patients` y el vínculo `user_patients`, y devuelve una sesión iniciada.
- `register/clinic` crea en una transacción la `Hospital` y su primer usuario
  `INSTITUTION_ADMIN`, y devuelve una sesión iniciada.
- Ambos endpoints aplican límite de solicitudes y validan duplicados de usuario,
  correo, documento de paciente y código de institución.

### Salud

```text
GET /api/v1/health
```

Responde `200` sin autenticación y se utiliza como healthcheck del despliegue.

### Instituciones

```text
GET   /api/v1/hospitals
GET   /api/v1/hospitals/:id
PATCH /api/v1/hospitals/:id
```

### Pacientes

```text
POST   /api/v1/patients
GET    /api/v1/patients
GET    /api/v1/patients/:id
PATCH  /api/v1/patients/:id
DELETE /api/v1/patients/:id
DELETE /api/v1/patients/:id/hard
```

`GET /api/v1/patients?scope=attended` limita la respuesta a los pacientes con al menos una cita en la institución del usuario autenticado. Los usuarios institucionales solo pueden consultar pacientes de su propia institución; el administrador general puede consultar pacientes con citas en cualquier institución.

La edición y desactivación de pacientes se reserva al administrador general. Los usuarios institucionales pueden registrar y consultar pacientes, pero no editarlos ni desactivarlos desde el portal de la clínica.

### Profesionales

```text
POST  /api/v1/professionals
GET   /api/v1/professionals
GET   /api/v1/professionals/:id
PATCH /api/v1/professionals/:id
```

### Citas

```text
POST /api/v1/appointments/:id/notify-reschedule
POST /api/v1/appointments/me/:id/notify-reschedule
```

### Notificaciones

```text
GET /api/v1/notifications
```

### Especialidades

```text
POST /api/v1/specialties
GET  /api/v1/specialties
GET  /api/v1/specialties/:id
```

`GET /api/v1/specialties?hospitalId=:hospitalId` limita la respuesta a las especialidades con profesionales asignados a esa institución y calcula `professionalCount` solo con dichos profesionales. Los usuarios institucionales solo pueden consultar su propia institución.

### Horarios

```text
POST  /api/v1/schedules
GET   /api/v1/schedules
GET   /api/v1/schedules/:id
PATCH /api/v1/schedules/:id
```

La configuración institucional permite administrar los horarios semanales por profesional. Un profesional sin horarios activos no genera turnos disponibles para agendar citas.

### Citas

```text
POST /api/v1/appointments
GET  /api/v1/appointments
GET  /api/v1/appointments/:id
PATCH /api/v1/appointments/:id

POST /api/v1/appointments/:id/cancel
POST /api/v1/appointments/:id/reschedule

GET  /api/v1/appointments/availability?professionalId=:professionalId&date=YYYY-MM-DD
```

### Portal del paciente

Requieren autenticación con rol `PATIENT` y solo operan sobre los pacientes vinculados mediante `user_patients`.

```text
GET  /api/v1/patients/me
PATCH /api/v1/patients/me/:id
GET  /api/v1/appointments/me
GET  /api/v1/appointments/me/:id   # incluye history y allowedTransitions
POST /api/v1/appointments/me
POST /api/v1/appointments/me/:id/cancel
POST /api/v1/appointments/me/:id/reschedule
```

### Disponibilidad para el portal del paciente

Requieren autenticación con rol `PATIENT`. Permiten construir el flujo guiado de reserva: clínica, profesional, fecha y turno disponible.

```text
GET /api/v1/appointments/availability/hospitals
GET /api/v1/appointments/availability/professionals?hospitalId=:hospitalId
GET /api/v1/appointments/availability/slots?hospitalId=:hospitalId&professionalId=:professionalId&date=YYYY-MM-DD
```

`slots` calcula los turnos libres a partir de `schedules`, la duración del turno y las citas activas del profesional. La fecha se interpreta en `America/Managua` y los horarios se devuelven en ISO 8601.

Los contratos de solicitud y respuesta deben documentarse mediante Swagger.

## 8. Formato de respuestas

Respuesta satisfactoria:

```json
{
  "success": true,
  "data": {},
  "message": "Operación realizada correctamente"
}
```

Respuesta de error:

```json
{
  "success": false,
  "error": {
    "code": "APPOINTMENT_CONFLICT",
    "message": "El horario seleccionado no está disponible"
  }
}
```

No devolver trazas internas ni información sensible.

Los listados deben utilizar paginación.

## 9. Reglas de validación

- Validación en frontend para mejorar la experiencia.
- Validación obligatoria en backend.
- Validación de tipos y formatos.
- Validación de relaciones existentes.
- Validación de permisos.
- Validación de estados permitidos.
- Validación de fechas y horarios.

El backend siempre tiene la última autoridad.

## 10. Requisitos no funcionales

### Seguridad

- Autenticación obligatoria para operaciones privadas.
- Autorización por roles y permisos.
- Protección de información personal.
- HTTPS en producción.
- Gestión segura de sesiones y tokens.
- Auditoría de operaciones sensibles.

### Rendimiento

- Paginación en listados.
- Índices para búsquedas.
- Consultas eficientes.
- Evitar consultas N+1.
- No cargar historiales completos innecesariamente.

### Disponibilidad

- Copias de seguridad periódicas.
- Procedimientos de restauración.
- Registro de errores.
- Monitoreo del backend.

### Mantenibilidad

- Código modular.
- Tipado estricto.
- Migraciones versionadas.
- Pruebas automatizadas.
- Documentación actualizada.

## 11. Criterios de aceptación

La primera versión funcional deberá cumplir:

1. Un administrador puede gestionar usuarios.
2. Un administrador puede gestionar hospitales.
3. Se pueden registrar pacientes.
4. Se pueden registrar profesionales.
5. Se pueden configurar especialidades.
6. Se pueden establecer horarios.
7. Se pueden consultar disponibilidades.
8. Se pueden programar citas.
9. No se permiten citas simultáneas para el mismo profesional.
10. Se pueden cancelar y reprogramar citas.
11. Se conserva el historial de cambios.
12. Se aplican controles de autorización.
13. Las operaciones sensibles quedan auditadas.

## 12. Control de cambios

Ninguna implementación debe cambiar el esquema de datos por conveniencia.

Toda nueva entidad, campo, relación o estado requiere:

1. Justificación funcional.
2. Justificación técnica.
3. Revisión de las relaciones existentes.
4. Actualización de SPEC.md.
5. Actualización de schema.prisma.
6. Migración de base de datos.
7. Pruebas automatizadas.

Este documento establece el contrato funcional y de datos de MiTurno.
