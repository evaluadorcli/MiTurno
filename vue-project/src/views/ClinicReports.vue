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
  CONFIRMED: 'bg-[#6A5ACD]',
  IN_PROGRESS: 'bg-violet-500',
  COMPLETED: 'bg-[#B8A7FF]',
  CANCELLED: 'bg-neutral-500',
  NO_SHOW: 'bg-rose-500',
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
        <h2 class="text-xl font-bold text-white sm:text-2xl">Reportes y Estadísticas</h2>
        <p class="text-sm text-neutral-400">{{ monthLabel }}</p>
      </div>
      <button
        type="button"
        class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#6A5ACD]/30 bg-neutral-800 px-4 py-2 text-xs font-semibold text-neutral-200 transition-colors hover:bg-neutral-700 disabled:opacity-60 sm:w-auto"
        :disabled="loading"
        @click="load"
      >
        <IconRefresh class="h-4 w-4" />
        {{ loading ? 'Actualizando…' : 'Actualizar' }}
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="loading && summary.length === 0"
      class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400"
    >
      Cargando métricas de citas…
    </div>

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-neutral-900 p-5 sm:p-6 rounded-3xl shadow-xs border border-[#6A5ACD]/20">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-neutral-400 uppercase">Tasa de Asistencia</p>
            <IconCheckCircle class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <h3 class="text-3xl font-black text-[#B8A7FF] mt-2">
            {{ attendanceRate === null ? '—' : `${attendanceRate}%` }}
          </h3>
        </div>

        <div class="bg-neutral-900 p-5 sm:p-6 rounded-3xl shadow-xs border border-[#6A5ACD]/20">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-neutral-400 uppercase">Total Citas del Mes</p>
            <IconCalendarCheck class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <h3 class="text-3xl font-black text-white mt-2">{{ total }}</h3>
        </div>

        <div class="bg-neutral-900 p-5 sm:p-6 rounded-3xl shadow-xs border border-[#6A5ACD]/20">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-neutral-400 uppercase">Completadas</p>
            <IconCheckCircle class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <h3 class="text-3xl font-black text-[#B8A7FF] mt-2">{{ completed }}</h3>
        </div>

        <div class="bg-neutral-900 p-5 sm:p-6 rounded-3xl shadow-xs border border-[#6A5ACD]/20">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-neutral-400 uppercase">Canceladas / No asistió</p>
            <IconCloseCircle class="h-5 w-5 text-rose-400" />
          </div>
          <h3 class="text-3xl font-black text-rose-400 mt-2">{{ cancelled + noShow }}</h3>
          <p class="text-xs text-neutral-400 mt-1">
            {{ cancelled }} canceladas · {{ noShow }} ausencias
          </p>
        </div>
      </div>

      <div class="bg-neutral-900 p-5 sm:p-6 rounded-3xl shadow-xs border border-[#6A5ACD]/20 space-y-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h3 class="font-bold text-white text-base">Distribución por Estado</h3>
            <p class="text-xs text-neutral-400 mt-1">Porcentaje calculado sobre el total del mes.</p>
          </div>
          <IconAccountAlert v-if="total === 0" class="h-6 w-6 text-neutral-300" />
        </div>

        <p v-if="total === 0" class="text-sm text-neutral-400">
          No hay citas registradas para este mes. Crea o agenda una cita para ver métricas reales.
        </p>

        <div v-else class="space-y-3">
          <div v-for="item in distribution" :key="item.status">
            <div class="flex justify-between text-xs font-semibold text-neutral-200 mb-1">
              <span>{{ item.label }}</span>
              <span>{{ item.count }} · {{ item.percent }}%</span>
            </div>
            <div class="w-full bg-neutral-800 h-2.5 rounded-full overflow-hidden">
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
