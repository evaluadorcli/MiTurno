<h1 align="center">MiTurno</h1>

<p align="center">
  <img src="vue-project/src/assets/logoMI.png" alt="MiTurno logo" width="180" />
</p>

<p align="center">
  <strong>Sistema de gestión de pacientes y citas médicas para hospitales públicos de Nicaragua</strong>
</p>

<p align="center">
  <a href="https://github.com/wh1te-fox/MiTurno"><img src="https://img.shields.io/badge/status-in--development-yellow?style=for-the-badge" alt="Status" /></a>
  <a href="https://vuejs.org/"><img src="https://img.shields.io/badge/Vue-3-42B883?style=for-the-badge&logo=vue.js&logoColor=white" alt="Vue" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind" /></a>
  <a href="https://nestjs.com/"><img src="https://img.shields.io/badge/NestJS-backend-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS" /></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue?style=for-the-badge" alt="License" /></a>
</p>

<p align="center">
  <a href="#estado-actual-del-proyecto">Estado</a> •
  <a href="#1-descripción-general-del-proyecto">Descripción</a> •
  <a href="#3-funcionalidades-principales">Funcionalidades</a> •
  <a href="#4-arquitectura-del-sistema">Arquitectura</a> •
  <a href="#8-instalación">Instalación</a> •
  <a href="#15-pruebas">Pruebas</a> •
  <a href="#20-limitaciones-y-hoja-de-ruta">Roadmap</a>
</p>

---

> **Estado:** MiTurno está en desarrollo activo. El repositorio contiene el prototipo del frontend en Vue 3 y la base del backend (NestJS + Prisma + PostgreSQL) con autenticación y gestión de usuarios; los módulos de pacientes, profesionales, horarios y citas están pendientes. Este README es el índice operativo del proyecto; la documentación especializada vive en los documentos enlazados.

---

## Estado actual del proyecto

> Última revisión: 2026-11-26

Esta sección permite a cualquier agente identificar **qué existe realmente** y **qué falta**. No asumir que una funcionalidad está implementada porque aparezca en la documentación.

| Área | Estado | Evidencia |
|---|---|---|
| Documentación | ✅ Completa (v1.0) | `CONTEXT.md`, `PRD.md`, `ARCHITECTURE.md`, `SPEC.md`, `SECURITY.md`, `AGENTS.md` |
| Frontend | 🟡 Prototipo | `vue-project/` en Vue 3 + JavaScript |
| Estilos | 🟡 Parcial | Tailwind CSS vía CDN en `vue-project/index.html` |
| Navegación | ❌ No implementada | Sin Vue Router; solo `HomeView` está montada |
| TypeScript | 🟡 Parcial (backend) | Backend en TypeScript; frontend sigue en JavaScript |
| Backend / API REST | 🟡 Scaffold | `backend/` NestJS con módulos auth y users; pacientes, profesionales, horarios y citas pendientes |
| Base de datos | 🟡 Esquema + migración | `backend/prisma/schema.prisma` y migración inicial con exclusión GiST |
| Autenticación / autorización | 🟡 Base | JWT + Argon2id + RBAC en auth/users; pruebas de alcance institucional pendientes |
| Pruebas | 🟡 Parcial | `npm test` (Jest) con pruebas unitarias de `AuthService` |
| CI/CD / Docker | 🟡 Docker local | `backend/Dockerfile` y `docker-compose.yml`; CI pendiente |

**Estado del prototipo:**

- El flujo de reserva (`BookingModal`) es visual: no persiste datos ni llama a una API.
- Las vistas de paciente e institución existen, pero no están conectadas por navegación.
- Hay datos de demostración hardcodeados; no deben tratarse como persistencia real.

**Punto de partida para un agente:**

1. Leer `AGENTS.md` y `ARCHITECTURE.md` antes de escribir código.
2. Revisar `SPEC.md` para el contrato funcional y de datos.
3. No implementar reglas de negocio únicamente en el frontend.
4. No simular persistencia con datos locales o ficticios.
5. No crear tablas, relaciones ni endpoints fuera de lo definido en `SPEC.md`.
6. Siguiente hito del MVP: módulos de pacientes, profesionales, horarios y citas; luego migración del frontend a TypeScript.

**Fuente de verdad ante contradicciones:** `PRD.md` → `ARCHITECTURE.md` → `SPEC.md` → código existente. Documentar el conflicto y solicitar decisión antes de improvisar.

---

## 1. Descripción general del proyecto

MiTurno es una aplicación web para digitalizar el registro de pacientes, la programación de citas y las operaciones administrativas de hospitales públicos de Nicaragua.

Resuelve la gestión manual de agendas, la falta de disponibilidad centralizada y la ausencia de trazabilidad en los procesos de reserva, cancelación y reprogramación de citas.

## 2. Contexto de negocio

- **Mercado inicial:** Nicaragua.
- **Zona horaria operativa:** `America/Managua`.
- **Idioma de interfaz:** español.
- **Actores:** administrador, recepcionista, médico y paciente (portal de autoservicio previsto).
- **Dominio:** salud pública; los datos personales y clínicos son información sensible y requieren controles de acceso y auditoría.

Detalle completo en [`CONTEXT.md`](CONTEXT.md), [`PRD.md`](PRD.md) y [`SECURITY.md`](SECURITY.md).

## 3. Funcionalidades principales

**Implementadas en el prototipo frontend:**

- Portal del paciente: panel, citas, historial, perfil y configuración.
- Portal institucional: panel, agenda, citas, pacientes, sala de espera, personal, reportes y configuración.
- Flujo de agendamiento y modales de gestión de citas.
- Formulario de registro de pacientes.
- Interfaz responsive.

**Objetivo funcional (backend pendiente):**

- Autenticación y autorización por roles.
- Gestión de usuarios, hospitales, especialidades y profesionales.
- Configuración de horarios y consulta de disponibilidad.
- Creación, cancelación y reprogramación de citas con historial.
- Auditoría de operaciones sensibles.

## 4. Arquitectura del sistema

Arquitectura objetivo cliente-servidor:

```text
Frontend SPA (Vue 3 + TypeScript + Tailwind)
        │  REST /api/v1
        ▼
Backend API (NestJS + Prisma)
        │
        ▼
PostgreSQL (UUID, TIMESTAMPTZ, migraciones versionadas)
```

Reglas clave:

- El frontend solo se comunica mediante la API REST; nunca accede directamente a PostgreSQL.
- El backend valida, autoriza y aplica las reglas de negocio.
- La integridad de citas (sin solapamientos por profesional) se protege en backend y en PostgreSQL.
- Módulos por dominio: auth, users, roles, hospitals, patients, specialties, professionals, schedules, appointments y audit.

Referencia obligatoria: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## 5. Decisiones tecnológicas

| Tecnología | Rol | Estado |
|---|---|---|
| Vue 3 (Composition API) | Interfaz de usuario | Implementado (JavaScript) |
| Vite | Desarrollo y compilación | Implementado |
| Tailwind CSS | Sistema de estilos | Implementado vía CDN |
| TypeScript | Tipado estático | Backend implementado; frontend objetivo |
| Vue Router / TanStack Vue Query / VeeValidate + Zod | Navegación, estado remoto y formularios | Objetivo |
| NestJS | API REST | Implementado (base: auth y users) |
| Prisma ORM | Persistencia y migraciones | Implementado (esquema + migración inicial) |
| PostgreSQL | Base de datos relacional | Esquema y migración inicial definidos |
| JWT + Argon2id | Autenticación y hash de contraseñas | Implementado (base) |

Justificación y reglas de dependencias en [`ARCHITECTURE.md`](ARCHITECTURE.md).

## 6. Estructura del proyecto

```text
MiTurno
├── backend/                # API NestJS + Prisma
│   ├── prisma/
│   │   ├── schema.prisma   # Esquema de datos
│   │   ├── migrations/     # Migración inicial con exclusión GiST
│   │   └── seed.ts         # Roles y especialidades
│   ├── src/
│   │   ├── common/         # Filtros, interceptores, guards y DTOs
│   │   ├── config/         # Validación de entorno
│   │   ├── database/       # PrismaService
│   │   └── modules/        # auth, users
│   ├── Dockerfile
│   └── package.json
├── vue-project/            # Frontend Vue 3 + Vite
│   ├── public/
│   ├── src/
│   │   ├── assets/         # Recursos estáticos
│   │   ├── components/     # Componentes reutilizables y de layout
│   │   ├── views/          # Vistas por dominio (paciente e institución)
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── docker-compose.yml      # PostgreSQL + backend
├── ARCHITECTURE.md         # Arquitectura técnica oficial
├── SPEC.md                 # Especificación funcional y de datos
├── PRD.md                  # Requerimientos del producto
├── SECURITY.md             # Políticas de seguridad
├── CONTEXT.md              # Contexto del negocio
├── AGENTS.md               # Reglas de trabajo para agentes
├── LICENSE
└── README.md
```

> La documentación especializada se mantiene actualmente en la raíz. La estructura objetivo contempla `docs/` para arquitectura, módulos, API y onboarding.

## 7. Requisitos previos

- **Node.js** `^20.19.0` o `>=22.12.0`.
- **npm** (incluido con Node.js).
- **Git**.
- **PostgreSQL 16** o Docker para el backend.

## 8. Instalación

```bash
# 1. Clonar el repositorio
git clone git@github.com:wh1te-fox/MiTurno.git
cd MiTurno

# 2. Entrar al frontend
cd vue-project

# 3. Instalar dependencias
npm install

# 4. Ejecutar en desarrollo
npm run dev

# 5. Compilar para producción
npm run build

# 6. Previsualizar la compilación
npm run preview
```

### Backend

```bash
cd backend

# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env

# 3. Generar el cliente Prisma
npm run prisma:generate

# 4. Aplicar migraciones (requiere PostgreSQL disponible)
npm run prisma:migrate

# 5. Cargar roles y especialidades
npm run prisma:seed

# 6. Ejecutar en desarrollo
npm run start:dev
```

Alternativa con Docker Compose (desde la raíz, con `backend/.env` configurado):

```bash
docker compose up --build
```

## 9. Variables de entorno

El backend incluye `backend/.env.example`. Copiarlo a `backend/.env` y ajustar los valores locales. Ningún archivo `.env` se versiona.

| Variable | Propósito | Ámbito |
|---|---|---|
| `VITE_API_URL` | URL base de la API REST | Frontend |
| `DATABASE_URL` | Conexión a PostgreSQL | Backend |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciales locales de PostgreSQL | Docker Compose |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Firma y expiración de tokens | Backend |
| `CORS_ORIGIN` | Orígenes permitidos, separados por coma | Backend |
| `PORT` / `NODE_ENV` | Puerto y entorno de ejecución | Backend |
| `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` | Administrador general opcional del seed | Backend |

Nunca se deben versionar secretos ni credenciales. Ver [`SECURITY.md`](SECURITY.md).

## 10. Base de datos

El esquema Prisma y la migración inicial están definidos en `backend/prisma/`. La migración debe aplicarse en un entorno con PostgreSQL 16; no hay una base de datos operativa versionada en el repositorio. El modelo definido en [`SPEC.md`](SPEC.md) incluye:

| Entidad | Propósito |
|---|---|
| `hospitals` | Centros hospitalarios |
| `roles` | Roles del sistema |
| `users` | Cuentas de acceso |
| `patients` | Datos de identificación de pacientes |
| `specialties` | Catálogo de especialidades |
| `professionals` | Profesionales médicos |
| `schedules` | Disponibilidad horaria |
| `appointments` | Citas médicas |
| `appointment_history` | Trazabilidad de estados |
| `audit_logs` | Operaciones sensibles |

Reglas: UUID como PK/FK, `TIMESTAMPTZ` para instantes, `DATE` para fechas de nacimiento, migraciones versionadas y restricción de exclusión GiST para evitar solapamientos de citas. La migración inicial incluye `btree_gist`, la exclusión de solapamientos activos y restricciones `CHECK` de horarios y duración de citas.

## 11. Flujo de la aplicación

**Estado actual:** `App.vue` monta `AppHeader`, `HomeView` y el `BookingModal`. Las vistas de paciente e institución existen pero aún no están conectadas mediante router.

**Flujo objetivo:**

1. El usuario se autentica y obtiene un token.
2. El frontend consulta datos mediante servicios REST.
3. Recepción registra al paciente y consulta disponibilidad.
4. Se selecciona profesional, fecha y hora.
5. El backend valida reglas y evita solapamientos en una transacción.
6. Se crea la cita y se registra el historial y la auditoría.
7. Cancelaciones y reprogramaciones actualizan el estado conservando trazabilidad.

## 12. Documentación de la API

La API base está implementada en `backend/` (prefijo `/api/v1`). Swagger/OpenAPI se expone en `/api/docs` fuera de producción.

| Recurso | Endpoints | Estado |
|---|---|---|
| Autenticación | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Implementado |
| Usuarios | `POST/GET /users`, `GET/PATCH /users/:id` | Implementado (SUPER_ADMIN / INSTITUTION_ADMIN) |
| Pacientes | `POST/GET /patients`, `GET/PATCH /patients/:id` | Pendiente |
| Profesionales | `POST/GET /professionals`, `GET/PATCH /professionals/:id` | Pendiente |
| Especialidades | `POST/GET /specialties`, `GET /specialties/:id` | Pendiente |
| Horarios | `POST/GET /schedules`, `GET/PATCH /schedules/:id` | Pendiente |
| Citas | `POST/GET /appointments`, `GET/PATCH /appointments/:id`, `POST /appointments/:id/cancel`, `POST /appointments/:id/reschedule`, `GET /appointments/availability` | Pendiente |

Los contratos se documentan con Swagger/OpenAPI.

## 13. Autenticación y autorización

**Implementado (base):**

- Autenticación mediante JWT (`POST /auth/login`, `GET /auth/me`).
- Contraseñas con hash **Argon2id**; nunca en texto plano ni en logs.
- Autorización basada en roles: `SUPER_ADMIN`, `INSTITUTION_ADMIN`, `RECEPTIONIST`, `DOCTOR`, `PATIENT`.
- Verificación de alcance institucional en el módulo de usuarios.
- Validación de DTOs, rate limiting en login y respuestas de error normalizadas.

**Pendiente:**

- Revocación de sesiones y cierre de sesión con estado.
- Auditoría de operaciones sensibles.
- Pruebas de acceso permitido/denegado entre instituciones.

Las protecciones del frontend no sustituyen la autorización del backend. Ver [`SECURITY.md`](SECURITY.md).

## 14. Flujo de desarrollo

- Trabajar en ramas descriptivas (`feat/`, `fix/`, `docs/`, `refactor/`); no sobre `main` sin autorización.
- Commits con **Conventional Commits**: `<type>(<scope>): <description>`, en inglés e imperativo.
- Reutilizar entidades, DTOs y servicios existentes; no duplicar lógica de negocio.
- Validar entradas y aplicar autorización en el backend.
- Actualizar documentación y migraciones cuando cambie el comportamiento.
- No introducir dependencias sin justificación.

Reglas completas en [`AGENTS.md`](AGENTS.md).

## 15. Pruebas

El backend usa **Jest** con `ts-jest` (`cd backend && npm test`). El frontend aún no tiene framework de pruebas.

Estrategia objetivo:

- **Backend:** pruebas unitarias de servicios/DTOs y de integración de endpoints y reglas de citas.
- **Frontend:** pruebas de componentes, formularios, estados de carga/error e integración con servicios REST.
- **Base de datos:** verificación de relaciones, restricciones y migraciones.
- Ejecutar pruebas y compilación antes de proponer un commit.

## 16. Despliegue

El backend incluye `backend/Dockerfile` y `docker-compose.yml` para desarrollo local. La integración continua aún no está configurada.

Objetivo según [`ARCHITECTURE.md`](ARCHITECTURE.md):

- Docker y Docker Compose para backend y base de datos.
- GitHub Actions para integración continua.
- Entornos separados: `development`, `test` y `production`.
- Frontend: `npm run build` genera `vue-project/dist`.
- HTTPS obligatorio en producción.

## 17. Observabilidad

No implementada. Objetivo:

- Logs estructurados sin datos clínicos ni personales sensibles.
- Registro de errores y monitoreo del backend.
- Auditoría de operaciones administrativas mediante `audit_logs`.
- Copias de seguridad y procedimientos de restauración.
- Monitoreo de consultas lentas y disponibilidad del servicio.

## 18. Manejo de errores

**Actual:** el frontend no cuenta con manejo centralizado de errores.

**Objetivo:** respuestas consistentes de la API:

```json
{ "success": true, "data": {}, "message": "Operación realizada correctamente" }
```

```json
{ "success": false, "error": { "code": "APPOINTMENT_CONFLICT", "message": "El horario seleccionado no está disponible" } }
```

No exponer trazas internas ni información sensible. La interfaz debe mostrar estados de carga, error, vacío y éxito.

## 19. Solución de problemas

| Problema | Causa probable | Solución |
|---|---|---|
| `npm install` falla | Versión de Node incompatible | Usar Node `^20.19.0` o `>=22.12.0` |
| Estilos no se aplican | Tailwind se carga por CDN en `index.html` | Verificar conexión a red o migrar a Tailwind integrado |
| Vistas no navegables | No hay Vue Router configurado | Solo `HomeView` está montada actualmente |
| Puerto ocupado en `npm run dev` | Otro proceso usa el puerto | Detener el proceso o ejecutar Vite con otro puerto |
| Cambios no reflejados | Caché de dependencias | Eliminar `node_modules` y reinstalar |

## 20. Limitaciones y hoja de ruta

**Limitaciones conocidas:**

- Backend, base de datos y API no implementados.
- Frontend en JavaScript, sin TypeScript ni Tailwind integrado.
- Sin Vue Router, gestión de estado remoto ni validación de formularios.
- Sin autenticación, autorización, pruebas ni CI/CD.

**Hoja de ruta (según [`PRD.md`](PRD.md)):**

- **P0 — MVP:** usuarios y autenticación, pacientes, hospitales, especialistas, disponibilidad, citas, cancelación/reprogramación, permisos y auditoría básica.
- **P1:** gestión de servicios, notificaciones, recordatorios, ubicación/mapas, reportes, lista de espera y agenda automática.
- **P2:** expediente clínico completo, constancias médicas, reportes avanzados y portal ampliado del paciente.

---

## Documentación especializada

| Documento | Contenido |
|---|---|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Arquitectura técnica y stack oficial |
| [`SPEC.md`](SPEC.md) | Especificación funcional, modelo de datos y API |
| [`PRD.md`](PRD.md) | Requerimientos del producto y priorización |
| [`SECURITY.md`](SECURITY.md) | Políticas y controles de seguridad |
| [`CONTEXT.md`](CONTEXT.md) | Contexto de negocio y visión del producto |
| [`AGENTS.md`](AGENTS.md) | Convenciones de trabajo y commits |

## Licencia

Distribuido bajo la licencia **GPL-3.0**. Consulta [`LICENSE`](LICENSE) para obtener más información.

([volver arriba](#miturno))
