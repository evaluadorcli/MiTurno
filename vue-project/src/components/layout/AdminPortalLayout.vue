<script setup>
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuth } from '@/features/auth/composables/useAuth'
import { roleLabel } from '@/features/auth/portal'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconCalendarCheckOutline from '~icons/mdi/calendar-check-outline'
import IconAccountGroupOutline from '~icons/mdi/account-group-outline'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconChartLine from '~icons/mdi/chart-line'
import IconCogOutline from '~icons/mdi/cog-outline'
import IconAccountOutline from '~icons/mdi/account-outline'
import IconArrowRight from '~icons/mdi/arrow-right'

const router = useRouter()
const { user, logout } = useAuth()

const displayName = computed(() => user.value?.username ?? 'Administrador')
const userRole = computed(() => roleLabel(user.value?.role))
const initials = computed(() => (user.value?.username ?? 'AD').slice(0, 2).toUpperCase())

const groups = [
  {
    title: 'Operación',
    description: 'Accesos diarios para la gestión de la institución.',
    modules: [
      {
        title: 'Clínicas',
        description: 'Panel operativo de la institución, agenda y citas.',
        icon: IconHospitalBuilding,
        to: '/portal/clinica',
      },
      {
        title: 'Citas',
        description: 'Consulta, crea y gestiona las citas de la institución.',
        icon: IconCalendarCheckOutline,
        to: '/portal/clinica/citas',
      },
      {
        title: 'Pacientes',
        description: 'Directorio de pacientes y registro de nuevos casos.',
        icon: IconAccountGroupOutline,
        to: '/portal/clinica/pacientes',
      },
      {
        title: 'Personal médico',
        description: 'Médicos, especialidades y disponibilidad.',
        icon: IconStethoscope,
        to: '/portal/clinica/personal',
      },
    ],
  },
  {
    title: 'Gestión',
    description: 'Análisis y configuración de la plataforma.',
    modules: [
      {
        title: 'Reportes',
        description: 'Métricas operativas y de atención institucional.',
        icon: IconChartLine,
        to: '/portal/clinica/reportes',
      },
      {
        title: 'Configuración',
        description: 'Datos institucionales y notificaciones de la clínica.',
        icon: IconCogOutline,
        to: '/portal/clinica/configuracion',
      },
      {
        title: 'Portal del paciente',
        description: 'Verifica la experiencia de autoservicio del paciente.',
        icon: IconAccountOutline,
        to: '/portal/paciente',
      },
    ],
  },
]

async function handleLogout() {
  await logout()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-neutral-950 font-sans">
    <header class="sticky top-0 z-30 border-b border-[#6A5ACD]/20 bg-neutral-950/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-6 lg:px-8">
        <RouterLink to="/" class="flex items-center gap-3">
          <img
            src="@/assets/logo-isotipo.jpg"
            class="h-9 w-9 rounded-lg object-cover mix-blend-screen"
            alt="Logo MiTurno"
          />
          <div>
            <span class="block text-lg leading-none font-extrabold tracking-tight text-white">
              MiTurno
            </span>
            <span class="text-[11px] font-semibold tracking-wide text-[#B8A7FF]">
              Administración general
            </span>
          </div>
        </RouterLink>

        <div class="flex items-center gap-3">
          <div class="hidden text-right sm:block">
            <p class="text-sm leading-tight font-semibold text-white">{{ displayName }}</p>
            <p class="text-xs text-neutral-400">{{ userRole }}</p>
          </div>
          <div class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6A5ACD] text-sm font-bold text-white">
            {{ initials }}
          </div>
          <button
            type="button"
            class="rounded-lg px-3 py-2 text-xs font-semibold text-neutral-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
            @click="handleLogout"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-6 lg:px-8">
      <section class="max-w-2xl">
        <p class="text-[11px] font-bold tracking-[0.14em] text-[#B8A7FF] uppercase">
          Administración general
        </p>
        <h1 class="mt-2 text-3xl font-black tracking-tight text-white">
          Hola, {{ displayName }}
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-neutral-400">
          Punto de acceso para administradores. Entra a los módulos operativos de MiTurno y
          supervisa la actividad de la institución.
        </p>
      </section>

      <section
        v-for="group in groups"
        :key="group.title"
        class="space-y-4"
      >
        <div class="flex flex-col gap-1 border-b border-[#6A5ACD]/20 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 class="text-lg font-bold text-white">{{ group.title }}</h2>
          <p class="text-xs text-neutral-500">{{ group.description }}</p>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <RouterLink
            v-for="module in group.modules"
            :key="module.title"
            :to="module.to"
            class="group rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 transition-all hover:-translate-y-0.5 hover:border-[#6A5ACD]/50"
          >
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6A5ACD]/15 text-[#B8A7FF] transition-transform group-hover:scale-105">
              <component :is="module.icon" class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-base font-bold text-white">{{ module.title }}</h3>
            <p class="mt-1 text-sm leading-relaxed text-neutral-400">{{ module.description }}</p>
            <span class="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#B8A7FF] transition-transform group-hover:translate-x-1">
              Abrir módulo <IconArrowRight class="h-4 w-4" />
            </span>
          </RouterLink>
        </div>
      </section>
    </main>
  </div>
</template>
