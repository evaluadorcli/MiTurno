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

const modules = [
  {
    title: 'Clínicas',
    description: 'Consulta el panel operativo de la institución, agenda y citas.',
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
    description: 'Accede al directorio de pacientes y registra nuevos casos.',
    icon: IconAccountGroupOutline,
    to: '/portal/clinica/pacientes',
  },
  {
    title: 'Personal médico',
    description: 'Supervisa médicos, especialidades y disponibilidad.',
    icon: IconStethoscope,
    to: '/portal/clinica/personal',
  },
  {
    title: 'Reportes',
    description: 'Revisa métricas operativas y de atención institucional.',
    icon: IconChartLine,
    to: '/portal/clinica/reportes',
  },
  {
    title: 'Configuración',
    description: 'Gestiona usuarios, roles, especialidades y horarios.',
    icon: IconCogOutline,
    to: '/portal/clinica/configuracion',
  },
  {
    title: 'Portal del paciente',
    description: 'Verifica la experiencia de autoservicio del paciente.',
    icon: IconAccountOutline,
    to: '/portal/paciente',
  },
]

async function handleLogout() {
  await logout()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 font-sans">
    <header class="bg-gray-900 text-white">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
        <RouterLink to="/" class="flex items-center space-x-3">
          <img src="@/assets/logoMI.png" class="h-9 w-auto" alt="Logo MiTurno" />
          <div>
            <span class="block text-lg font-extrabold tracking-tight leading-none">MiTurno</span>
            <span class="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
              Administración general
            </span>
          </div>
        </RouterLink>

        <div class="flex items-center space-x-3">
          <div class="hidden sm:block text-right">
            <p class="text-sm font-semibold leading-tight">{{ displayName }}</p>
            <p class="text-xs text-gray-400">{{ userRole }}</p>
          </div>
          <div class="w-9 h-9 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm">
            {{ initials }}
          </div>
          <button
            type="button"
            class="text-xs font-semibold text-gray-300 hover:text-white px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
            @click="handleLogout"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <section>
        <h1 class="text-3xl font-black text-gray-900 tracking-tight">
          Hola, {{ displayName }}
        </h1>
        <p class="text-gray-600 mt-2 max-w-2xl">
          Este es el punto de acceso para administradores. Desde aquí puedes entrar a los módulos
          operativos disponibles de MiTurno.
        </p>
      </section>

      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <RouterLink
          v-for="module in modules"
          :key="module.title"
          :to="module.to"
          class="group bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
        >
          <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 text-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
            <component :is="module.icon" class="h-6 w-6" />
          </div>
          <h2 class="mt-4 text-lg font-bold text-gray-900">{{ module.title }}</h2>
          <p class="mt-1 text-sm text-gray-600 leading-relaxed">{{ module.description }}</p>
          <span class="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 group-hover:translate-x-1 transition-transform">
            Abrir módulo <IconArrowRight class="h-4 w-4" />
          </span>
        </RouterLink>
      </section>
    </main>
  </div>
</template>
