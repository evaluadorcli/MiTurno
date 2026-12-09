<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import IconRefresh from '~icons/mdi/refresh'
import IconCalendarCheck from '~icons/mdi/calendar-check-outline'
import IconCheckCircle from '~icons/mdi/check-circle-outline'
import IconCloseCircle from '~icons/mdi/close-circle-outline'
import IconAccountAlert from '~icons/mdi/account-alert-outline'
import { ApiError } from '@/services/http'
import { clinicAppointmentsService } from '@/features/clinic/services/clinic-appointments.service'
import {
  STATUS_LABELS,
  type AppointmentStatus,
  type AppointmentSummaryEntry,
} from '@/features/appointments/types'

const summary = ref<AppointmentSummaryEntry[]>([])
const loading = ref(false)
const error = ref('')

const statusOrder: AppointmentStatus[] = [
  'PENDING',
  'SCHEDULED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]

const monthLabel = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  month: 'long',
  year: 'numeric',
}).format(new Date())

const counts = computed<Record<AppointmentStatus, number>>(() => {
  const result: Record<AppointmentStatus, number> = {
    PENDING: 0,
    SCHEDULED: 0,
    CONFIRMED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
  }

  for (const entry of summary.value) {
    result[entry.status] = entry.count
  }

  return result
})

const total = computed(() =>
  statusOrder.reduce((accumulator, status) => accumulator + counts.value[status], 0),
)

const completed = computed(() => counts.value.COMPLETED)
const cancelled = computed(() => counts.value.CANCELLED)
const noShow = computed(() => counts.value.NO_SHOW)

const attendanceRate = computed<number | null>(() => {
  const attended = completed.value
  const denominator = completed.value + noShow.value
  if (denominator === 0) {
    return null
  }
  return Math.round((attended / denominator) * 1000) / 10
})

const distribution = computed(() =>
  statusOrder
    .map((status) => ({
      status,
      label: STATUS_LABELS[status],
      count: counts.value[status],
      percent: total.value > 0 ? Math.round((counts.value[status] / total.value) * 1000) / 10 : 0,
    }))
    .filter((item) => item.count > 0),
)

const statusBarClasses: Record<AppointmentStatus, string> = {
  PENDING: 'bg-amber-500',
  SCHEDULED: 'bg-sky-500',
  CONFIRMED: 'bg-blue-600',
  IN_PROGRESS: 'bg-violet-500',
  COMPLETED: 'bg-emerald-500',
  CANCELLED: 'bg-gray-400',
  NO_SHOW: 'bg-red-500',
}

function startOfMonthIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return new Date(`${values.year}-${values.month}-01T00:00:00-06:00`).toISOString()
}

function endOfMonthIso(): string {
  const start = new Date(startOfMonthIso())
  const next = new Date(start.getTime())
  next.setUTCMonth(next.getUTCMonth() + 1)
  return new Date(next.getTime() - 1).toISOString()
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''

  try {
    summary.value = await clinicAppointmentsService.summary({
      from: startOfMonthIso(),
      to: endOfMonthIso(),
    })
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las métricas de citas'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Reportes y Estadísticas Clínicas</h2>
        <p class="text-sm text-gray-500">
          Resumen real de citas de {{ monthLabel }} según los registros de la clínica.
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded-xl text-xs transition-colors disabled:opacity-60"
        :disabled="loading"
        @click="load"
      >
        <IconRefresh class="h-4 w-4" />
        {{ loading ? 'Actualizando…' : 'Actualizar' }}
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="loading && summary.length === 0"
      class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500"
    >
      Cargando métricas de citas…
    </div>

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-6 rounded-3xl shadow-xs border border-gray-100">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-gray-500 uppercase">Tasa de Asistencia</p>
            <IconCheckCircle class="h-5 w-5 text-emerald-600" />
          </div>
          <h3 class="text-3xl font-black text-emerald-600 mt-2">
            {{ attendanceRate === null ? '—' : `${attendanceRate}%` }}
          </h3>
          <p class="text-xs text-gray-500 mt-1">Completadas sobre completadas y ausencias</p>
        </div>

        <div class="bg-white p-6 rounded-3xl shadow-xs border border-gray-100">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-gray-500 uppercase">Total Citas del Mes</p>
            <IconCalendarCheck class="h-5 w-5 text-blue-600" />
          </div>
          <h3 class="text-3xl font-black text-gray-900 mt-2">{{ total }}</h3>
          <p class="text-xs text-gray-500 mt-1">Todos los estados registrados</p>
        </div>

        <div class="bg-white p-6 rounded-3xl shadow-xs border border-gray-100">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-gray-500 uppercase">Completadas</p>
            <IconCheckCircle class="h-5 w-5 text-emerald-600" />
          </div>
          <h3 class="text-3xl font-black text-emerald-600 mt-2">{{ completed }}</h3>
          <p class="text-xs text-gray-500 mt-1">Citas atendidas en el mes</p>
        </div>

        <div class="bg-white p-6 rounded-3xl shadow-xs border border-gray-100">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-gray-500 uppercase">Canceladas / No asistió</p>
            <IconCloseCircle class="h-5 w-5 text-red-500" />
          </div>
          <h3 class="text-3xl font-black text-red-500 mt-2">{{ cancelled + noShow }}</h3>
          <p class="text-xs text-gray-500 mt-1">
            {{ cancelled }} canceladas · {{ noShow }} ausencias
          </p>
        </div>
      </div>

      <div class="bg-white p-6 rounded-3xl shadow-xs border border-gray-100 space-y-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h3 class="font-bold text-gray-900 text-base">Distribución por Estado</h3>
            <p class="text-xs text-gray-500 mt-1">Porcentaje calculado sobre el total del mes.</p>
          </div>
          <IconAccountAlert v-if="total === 0" class="h-6 w-6 text-gray-300" />
        </div>

        <p v-if="total === 0" class="text-sm text-gray-500">
          No hay citas registradas para este mes. Crea o agenda una cita para ver métricas reales.
        </p>

        <div v-else class="space-y-3">
          <div v-for="item in distribution" :key="item.status">
            <div class="flex justify-between text-xs font-semibold text-gray-700 mb-1">
              <span>{{ item.label }}</span>
              <span>{{ item.count }} · {{ item.percent }}%</span>
            </div>
            <div class="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
              <div
                :class="['h-2.5 rounded-full', statusBarClasses[item.status]]"
                :style="{ width: `${item.percent}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
