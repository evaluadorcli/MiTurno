# Servicios y operación local

> Última verificación: 2026-11-30
> Ámbito: entorno local de MiTurno.
> Los valores sensibles (`JWT_SECRET`, contraseñas de base de datos y de seed) se omiten deliberadamente.

## 1. Servicios

| Servicio | Tecnología | Puerto local | URL / destino | Estado verificado |
|---|---|---|---|---|
| Base de datos | PostgreSQL 16 (`postgres:16-alpine`) | `5432` | `localhost:5432/miturno` | Contenedor Podman `miturno-db` activo |
| Backend | NestJS + Prisma | `3000` | `http://localhost:3000/api/v1` | Activo con `node dist/main.js` |
| Swagger | OpenAPI | `3000` | `http://localhost:3000/api/docs` | Disponible fuera de producción |
| Frontend | Vue 3 + Vite | `5173` | `http://localhost:5173` | Activo con `npm run dev` |

Flujo:

```text
Navegador → Vite (5173) → API NestJS (3000) → Prisma → PostgreSQL (5432)
```

El frontend nunca accede directamente a PostgreSQL. La API aplica validación, autorización y reglas de negocio.

## 2. Requisitos

- Node.js `^20.19.0` o `>=22.12.0`.
- npm.
- Git.
- PostgreSQL 16 local, o Podman/Docker para ejecutar PostgreSQL en contenedor.
- Docker Compose es opcional; el entorno actual usa Podman.

## 3. Configuración actual

### 3.1 Backend

Archivo: `backend/.env` (no versionado).

| Variable | Valor actual | Notas |
|---|---|---|
| `NODE_ENV` | `development` | Habilita Swagger y desactiva CSP estricta |
| `PORT` | `3000` | Puerto de la API |
| `DATABASE_URL` | `postgresql://<usuario>:<password>@localhost:5432/miturno?schema=public` | Credenciales omitidas |
| `JWT_SECRET` | Configurado | Valor omitido |
| `JWT_EXPIRES_IN` | `1h` | Expiración del token |
| `CORS_ORIGIN` | `http://localhost:5173` | Origen permitido para el frontend |
| `SEED_ADMIN_USERNAME` | `admin` | Administrador general del seed |
| `SEED_ADMIN_PASSWORD` | Configurado | Valor omitido |
| `SEED_DEMO_PASSWORD` | No definido | `seed-demo` usa `SEED_ADMIN_PASSWORD` como respaldo |
| `SEED_PATIENT_*` | No definidos | El seed base no crea paciente de portal |
| `POSTGRES_*` | Configurados | Valores omitidos |

Notas:

- Las variables `POSTGRES_*` de `backend/.env` **no** alimentan el servicio `db` de `docker-compose.yml`; ese servicio lee el `.env` de la raíz.
- `DATABASE_URL` y `JWT_SECRET` son obligatorios; el backend falla al iniciar si faltan.
- El login tiene un límite de **5 intentos por minuto** y la API un límite global de **100 solicitudes por minuto**.

### 3.2 Frontend

Archivo: `vue-project/.env` (actualmente no existe).

Sin `.env`, el frontend usa el valor por defecto:

```text
VITE_API_URL=http://localhost:3000/api/v1
```

Para cambiarlo:

```bash
cd vue-project
cp .env.example .env
# editar VITE_API_URL
```

Vite escucha por defecto en `localhost:5173`. Para exponerlo en la red local:

```bash
npm run dev -- --host 0.0.0.0
```

### 3.3 PostgreSQL actual

El entorno verificado usa Podman, no Docker Compose:

| Dato | Valor |
|---|---|
| Contenedor | `miturno-db` |
| Imagen | `docker.io/library/postgres:16-alpine` |
| Puerto | `0.0.0.0:5432 → 5432` |
| Volumen | `miturno_pgdata:/var/lib/postgresql/data` |
| Base de datos | `miturno` |
| Usuario | Configurado; valor omitido |
| Contraseña | Configurada; valor omitido |

Comandos:

```bash
podman start miturno-db
podman ps
podman logs -f miturno-db
podman stop miturno-db
```

El volumen `miturno_pgdata` conserva los datos entre reinicios. No eliminar el contenedor ni el volumen sin respaldo.

### 3.4 Docker Compose

`docker-compose.yml` define dos servicios:

| Servicio | Puerto | Función |
|---|---|---|
| `db` | `5432` | PostgreSQL 16 con volumen `miturno_pgdata` |
| `backend` | `3000` | API; ejecuta `prisma migrate deploy` y `node dist/main.js` |

Requisitos:

- Un `.env` en la raíz con `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB`.
- `backend/.env` con `JWT_SECRET`, `DATABASE_URL` y demás variables.
- Docker daemon activo.

Actualmente el `.env` raíz no existe, por lo que `docker compose` falla con errores de variables requeridas. El entorno actual usa el contenedor Podman descrito arriba. No ejecutar Docker Compose y el contenedor Podman al mismo tiempo: ambos intentan usar el puerto `5432`.

## 4. Puesta en marcha

### 4.1 Opción actual: Podman + procesos locales

#### 1. Base de datos

```bash
cd "$(git rev-parse --show-toplevel)"
podman start miturno-db
podman ps
```

#### 2. Backend

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```

`start:dev` compila y recarga al cambiar archivos. Para ejecutar la versión compilada:

```bash
npm run build
npm run start:prod
```

Si el backend ya está corriendo en otra terminal, detenerlo antes de iniciar otro proceso en el puerto `3000`.

#### 3. Frontend

En otra terminal:

```bash
cd vue-project
npm install
npm run dev
```

Abrir `http://localhost:5173`.

### 4.2 Opción Docker Compose

1. Crear un `.env` en la raíz con:

```text
POSTGRES_USER=<usuario>
POSTGRES_PASSWORD=<contraseña>
POSTGRES_DB=miturno
```

2. Verificar `backend/.env`.
3. Detener el contenedor Podman si está usando el puerto `5432`:

```bash
podman stop miturno-db
```

4. Levantar los servicios:

```bash
docker compose up -d db
docker compose up --build backend
```

El backend del compose aplica migraciones automáticamente y escucha en `http://localhost:3000`. El frontend no está incluido en Compose; ejecutarlo con `npm run dev`.

### 4.3 PostgreSQL local sin contenedor

Si se usa una instalación local de PostgreSQL 16:

1. Crear la base `miturno`.
2. Ajustar `DATABASE_URL` en `backend/.env`.
3. Ejecutar:

```bash
cd backend
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```

## 5. Seeds y datos de demostración

### 5.1 Seed base

```bash
cd backend
npm run prisma:seed
```

Crea o actualiza:

- Roles del sistema.
- Especialidades.
- Administrador general, solo si `SEED_ADMIN_USERNAME` y `SEED_ADMIN_PASSWORD` están definidos.
- Paciente de portal, solo si `SEED_PATIENT_*` están definidos.

Prisma carga automáticamente `backend/.env` al ejecutar `prisma db seed`.

### 5.2 Seed de demostración

`seed-demo` no carga `.env` por sí solo; exportar las variables primero:

```bash
cd backend
set -a
. ./.env
set +a
npm run seed:demo
```

Crea o actualiza:

- Hospital `Hospital Demo MiTurno` (`HCM-DEMO`) y clínica de prueba `Clínica de Prueba MiTurno` (`CLINICA-TEST`).
- Usuarios de demostración para ambas instituciones.
- Profesionales y asignaciones a cada institución.
- Horarios de los profesionales: todos los días, `08:00–12:00` y `13:00–17:00`, turnos de 30 minutos.
- Pacientes y citas de ejemplo; la clínica de prueba incluye pacientes `TEST-0001` a `TEST-0003` y citas de hoy, ayer y mañana.

> `seed-demo` elimina y recrea los horarios de los profesionales demo y de prueba. Usarlo solo en desarrollo.

### 5.3 Usuarios de demostración

| Usuario | Rol | Notas |
|---|---|---|
| `admin` | `SUPER_ADMIN` | Creado por el seed base |
| `clinica.admin` | `INSTITUTION_ADMIN` | Creado por `seed-demo` |
| `recepcion.demo` | `RECEPTIONIST` | Creado por `seed-demo` |
| `doctor.roberto` | `DOCTOR` | Creado por `seed-demo` |
| `doctor.sofia` | `DOCTOR` | Creado por `seed-demo` |
| `paciente.demo` | `PATIENT` | Creado por `seed-demo`; vinculado a pacientes de ejemplo |
| `prueba.admin` | `INSTITUTION_ADMIN` | Creado por `seed-demo`; administra `CLINICA-TEST` |
| `prueba.recepcion` | `RECEPTIONIST` | Creado por `seed-demo`; pertenece a `CLINICA-TEST` |
| `prueba.doctor` | `DOCTOR` | Creado por `seed-demo`; pertenece a `CLINICA-TEST` |
| `prueba.doctor2` | `DOCTOR` | Creado por `seed-demo`; pertenece a `CLINICA-TEST` |

La contraseña de los usuarios demo es `SEED_DEMO_PASSWORD` o, si no está definida, `SEED_ADMIN_PASSWORD`. No documentar ni versionar el valor.

Si `paciente.demo` no existe, ejecutar `seed-demo`; el usuario `paciente` de bases anteriores no sustituye al usuario demo actual.

## 6. Verificación

```bash
# Contenedor de base de datos
podman ps

# Puertos
ss -ltnp | grep -E ':3000|:5173|:5432'

# Swagger (fuera de producción)
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/api/docs

# Frontend
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/

# Login (reemplazar <password>)
curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"admin","password":"<password>"}'
```

Resultados esperados:

- `podman ps`: `miturno-db` en estado `Up`.
- Swagger: `200`.
- Frontend: `200`.
- Login: `200` con `success: true` y un `accessToken`.

No existe endpoint `/health`; usar Swagger o el login para comprobar la API.

## 7. Comandos útiles

### Backend (`backend/`)

| Comando | Uso |
|---|---|
| `npm run start:dev` | Desarrollo con recarga |
| `npm run build` | Compilar a `dist/` |
| `npm run start:prod` | Ejecutar `dist/main.js` |
| `npm run typecheck` | Verificar tipos sin emitir |
| `npm test` | Pruebas Jest |
| `npm run test:cov` | Cobertura |
| `npm run prisma:generate` | Generar cliente Prisma |
| `npm run prisma:migrate` | Crear/aplicar migración en desarrollo |
| `npm run prisma:deploy` | Aplicar migraciones existentes |
| `npm run prisma:seed` | Roles, especialidades y seeds opcionales |
| `npm run seed:demo` | Datos de demostración y clínica de prueba |

### Frontend (`vue-project/`)

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor Vite |
| `npm run build` | Compilación de producción |
| `npm run preview` | Previsualizar compilación |
| `npm run typecheck` | Verificar tipos con `vue-tsc` |

## 8. Diagnóstico de problemas

### “No se pudo conectar con el servidor”

1. Verificar que PostgreSQL esté activo: `podman ps`.
2. Verificar que el backend escuche en `3000`.
3. Verificar que el frontend apunte a `http://localhost:3000/api/v1`.
4. Revisar la consola del backend y la pestaña Network del navegador.

### `Cannot find module '.../dist/main'`

Puede ocurrir si `nest build` reutiliza un `tsconfig.build.tsbuildinfo` obsoleto y no emite JavaScript. Limpiar y reconstruir:

```bash
cd backend
rm -f tsconfig.build.tsbuildinfo tsconfig.tsbuildinfo
rm -rf dist
npm run build
```

### `docker compose` indica variables `POSTGRES_*` requeridas

Falta el `.env` de la raíz. Crearlo con `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB`, o usar el contenedor Podman actual.

### `ECONNREFUSED 127.0.0.1:5432`

PostgreSQL no está activo o el puerto está ocupado. Iniciar `miturno-db` y comprobar que no haya otro PostgreSQL usando `5432`.

### `401 INVALID_CREDENTIALS` con `paciente.demo`

El usuario demo no existe o la contraseña no coincide. Ejecutar `seed-demo` con las variables exportadas y usar la contraseña configurada.

### `429 TOO_MANY_REQUESTS`

Se superó el límite de login (5 intentos por minuto). Esperar un minuto antes de reintentar.

### Error de CORS

`CORS_ORIGIN` debe incluir el origen exacto del frontend, por ejemplo `http://localhost:5173`. Reiniciar el backend después de cambiarlo.

### Migraciones

- En desarrollo, para crear una migración: `npm run prisma:migrate`.
- En una base existente o entorno compartido: `npm run prisma:deploy`.
- No editar migraciones ya aplicadas. Respaldar la base antes de cambios de esquema.

## 9. Seguridad

- No versionar `.env` ni pegar secretos en documentación, capturas o issues.
- Rotar `JWT_SECRET` y contraseñas si se exponen.
- La contraseña demo actual reutiliza `SEED_ADMIN_PASSWORD`; usar solo en desarrollo.
- Swagger se deshabilita cuando `NODE_ENV=production`.
- El frontend no sustituye la autorización del backend.
- Aplicar el principio de mínimo privilegio a los usuarios de PostgreSQL.

## 10. Archivos de referencia

| Archivo | Contenido |
|---|---|
| `backend/.env.example` | Variables del backend |
| `vue-project/.env.example` | Variable del frontend |
| `docker-compose.yml` | PostgreSQL + backend en contenedores |
| `backend/Dockerfile` | Imagen multi-stage del backend |
| `backend/prisma/schema.prisma` | Esquema de datos |
| `backend/prisma/migrations/` | Migraciones versionadas |
| `backend/prisma/seed.ts` | Seed base |
| `backend/prisma/seed-demo.ts` | Datos de demostración |
| `README.md` | Descripción general e instalación |
| `docs/database/miturno-er.md` | Modelo entidad-relación |
