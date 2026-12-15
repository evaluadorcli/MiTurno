<h1 align="center">MiTurno</h1>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-on-dark.png" />
    <img src="docs/assets/logo-on-light.png" alt="MiTurno logo" width="140" />
  </picture>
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
  <a href="#descripción">Descripción</a> •
  <a href="#stack">Stack</a> •
  <a href="#inicio-rápido">Inicio rápido</a> •
  <a href="#estado">Estado</a> •
  <a href="#documentación">Documentación</a>
</p>

---

> **Estado:** MiTurno está en desarrollo activo. El frontend (Vue 3 + TypeScript) y el backend (NestJS + Prisma + PostgreSQL) cubren autenticación, pacientes, profesionales, horarios, citas y notificaciones. La documentación detallada vive en [`docs/overview.md`](docs/overview.md).

## Descripción

MiTurno digitaliza el registro de pacientes, la programación de citas y las operaciones administrativas de hospitales públicos de Nicaragua, reemplazando la gestión manual de agendas y aportando trazabilidad a reservas, cancelaciones y reprogramaciones.

El sistema nace para resolver tres problemas frecuentes en la operación hospitalaria: agendas dispersas sin disponibilidad centralizada, procesos de reserva y reprogramación sin registro auditable, y atención al paciente sin un canal de autoservicio. MiTurno centraliza esa operación en una única plataforma con dos portales:

- **Portal institucional:** recepción y administración gestionan agenda, pacientes, personal, sala de espera, reportes y configuración de la clínica.
- **Portal del paciente:** cada persona agenda, consulta, cancela y reprograma sus citas sin intermediarios.

**Características principales:**

- Autenticación con JWT y autorización por roles (`SUPER_ADMIN`, `INSTITUTION_ADMIN`, `RECEPTIONIST`, `DOCTOR`, `PATIENT`).
- Gestión de pacientes, profesionales, especialidades y horarios.
- Creación de citas con consulta de disponibilidad y prevención de solapamientos.
- Cancelación y reprogramación con historial de estados.
- Notificaciones de reagendamiento por SMTP y WhatsApp Cloud API.

**Contexto:** mercado inicial Nicaragua, zona horaria `America/Managua`, interfaz en español y dominio de salud pública, por lo que los datos personales y clínicos se tratan como información sensible.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3 + TypeScript + Tailwind CSS (Vite) |
| Backend | NestJS + Prisma ORM |
| Base de datos | PostgreSQL 16 |
| Autenticación | JWT + Argon2id |

## Inicio rápido

```bash
# Frontend
cd vue-project
cp .env.example .env
npm install
npm run dev

# Backend
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

Guía completa en [`docs/overview.md`](docs/overview.md#9-instalación) y [`docs/services.md`](docs/services.md).

## Estado

| Área | Estado |
|---|---|
| Frontend | 🟡 Prototipo (portales de paciente e institución con API real) |
| Backend / API REST | 🟡 Parcial (auth, pacientes, profesionales, horarios, citas, notificaciones) |
| Base de datos | 🟡 Esquema + migraciones |
| Pruebas | 🟡 Unitarias en backend (Jest); frontend sin framework |
| CI/CD | 🟡 Docker local; CI pendiente |

Detalle completo en [`docs/overview.md`](docs/overview.md#1-estado-actual-del-proyecto).

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/overview.md`](docs/overview.md) | Descripción general, arquitectura, instalación, API, estado y hoja de ruta |
| [`docs/services.md`](docs/services.md) | Servicios, arranque y configuración local |
| [`docs/database/miturno-er.md`](docs/database/miturno-er.md) | Diagrama entidad-relación |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Arquitectura técnica y stack oficial |
| [`SPEC.md`](SPEC.md) | Especificación funcional, modelo de datos y API |
| [`PRD.md`](PRD.md) | Requerimientos del producto y priorización |
| [`SECURITY.md`](SECURITY.md) | Políticas y controles de seguridad |
| [`CONTEXT.md`](CONTEXT.md) | Contexto de negocio y visión del producto |
| [`AGENTS.md`](AGENTS.md) | Convenciones de trabajo y commits |

## Licencia

Distribuido bajo la licencia **GPL-3.0**. Consulta [`LICENSE`](LICENSE) para obtener más información.
