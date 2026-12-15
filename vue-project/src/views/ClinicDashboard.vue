<script setup>
import { ref, computed } from 'vue'
import IconCalendarToday from '~icons/mdi/calendar-today'
import IconCheckCircleOutline from '~icons/mdi/check-circle-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconCloseCircleOutline from '~icons/mdi/close-circle-outline'
import IconSeatOutline from '~icons/mdi/seat-outline'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconPlus from '~icons/mdi/plus'
import BaseButton from '@/components/BaseButton.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import IconChevronRight from '~icons/mdi/chevron-right'

const props = defineProps({
  appointments: {
    type: Array,
    required: true
  },
  canCreate: {
    type: Boolean,
    default: true
  }
})

defineEmits(['view-appointment', 'new-appointment'])

const statusFilter = ref('todos')

const filteredAppointments = computed(() => {
  if (statusFilter.value === 'todos') return props.appointments
  return props.appointments.filter(a => a.status.toLowerCase() === statusFilter.value.toLowerCase())
})

const totalToday = computed(() => props.appointments.length)
const attended = computed(
  () => props.appointments.filter(a => ['COMPLETED', 'IN_PROGRESS'].includes(a.statusCode)).length,
)
const pending = computed(
  () => props.appointments.filter(a => ['PENDING', 'SCHEDULED'].includes(a.statusCode)).length,
)
const cancelled = computed(
  () => props.appointments.filter(a => a.statusCode === 'CANCELLED').length,
)
const waiting = computed(
  () => props.appointments.filter(a => a.statusCode === 'CONFIRMED').length,
)
const doctorsCount = computed(
  () => new Set(props.appointments.map(a => a.doctor)).size,
)

const kpis = computed(() => [
  { label: 'Citas de hoy', value: totalToday.value, icon: IconCalendarToday, tone: 'text-white' },
  { label: 'Atendidos', value: attended.value, icon: IconCheckCircleOutline, tone: 'text-[#B8A7FF]' },
  { label: 'Pendientes', value: pending.value, icon: IconClockOutline, tone: 'text-amber-400' },
  { label: 'Canceladas', value: cancelled.value, icon: IconCloseCircleOutline, tone: 'text-rose-400' },
  { label: 'En espera', value: waiting.value, icon: IconSeatOutline, tone: 'text-[#B8A7FF]' },
  { label: 'Médicos', value: doctorsCount.value, icon: IconStethoscope, tone: 'text-white' },
])
</script>

<template>
  <div class="space-y-6 pb-12">
    <!-- Resumen del día (KPI Cards) -->
    <section>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div
          v-for="kpi in kpis"
          :key="kpi.label"
          class="flex flex-col justify-between rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4 shadow-xs sm:p-5"
        >
          <div class="flex items-center justify-between gap-2 text-xs font-medium text-neutral-400 sm:text-sm">
            <span>{{ kpi.label }}</span>
            <component :is="kpi.icon" class="h-5 w-5 shrink-0" :class="kpi.tone" />
          </div>
          <p class="mt-3 text-2xl font-black leading-none sm:text-3xl" :class="kpi.tone">
            {{ kpi.value }}
          </p>
        </div>
      </div>
    </section>

    <!-- Agenda del día -->
    <section class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="p-6 border-b border-[#6A5ACD]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold text-white">
            Agenda de hoy
            <span class="text-sm font-medium text-neutral-400">({{ filteredAppointments.length }})</span>
          </h2>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:space-x-3">
          <select v-model="statusFilter" class="w-full rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 px-3 py-2 text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD] sm:w-auto">
            <option value="todos">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Programada">Programada</option>
            <option value="Confirmada">Confirmada</option>
            <option value="En consulta">En consulta</option>
            <option value="Completada">Completada</option>
            <option value="Cancelada">Cancelada</option>
            <option value="No asistió">No asistió</option>
          </select>
          <button
            v-if="canCreate"
            @click="$emit('new-appointment')"
            class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#7c6dd8] sm:w-auto"
          >
            <IconPlus class="h-4 w-4" />
            Nueva cita
          </button>
        </div>
      </div>

      <p
        v-if="filteredAppointments.length === 0"
        class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12"
      >
        {{
          statusFilter === 'todos'
            ? 'No hay citas agendadas para hoy.'
            : 'No hay citas con este estado.'
        }}
      </p>

      <template v-else>
        <ul class="divide-y divide-[#6A5ACD]/15 lg:hidden">
          <li v-for="app in filteredAppointments" :key="app.id" class="space-y-3 px-4 py-4">
            <div class="flex items-start gap-3">
              <div class="flex w-16 shrink-0 flex-col items-center rounded-xl border border-[#6A5ACD]/25 bg-[#6A5ACD]/10 px-2 py-2 text-center">
                <span class="text-[10px] font-bold uppercase tracking-wide text-[#B8A7FF]">Hora</span>
                <span class="mt-0.5 text-xs font-bold leading-tight text-white">{{ app.time }}</span>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <p class="truncate font-bold text-white">{{ app.patientName }}</p>
                  <AppStatusBadge :status="app.statusCode" size="sm" />
                </div>
                <p class="mt-1 text-sm text-neutral-300">
                  {{ app.doctor }}
                  <span class="text-neutral-500">· {{ app.specialty }}</span>
                </p>
              </div>
            </div>

            <BaseButton block size="sm" variant="secondary" @click="$emit('view-appointment', app)">
              Ver detalle
              <IconChevronRight class="h-4 w-4" />
            </BaseButton>
          </li>
        </ul>

        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#6A5ACD]/20 bg-neutral-950 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                <th class="px-4 py-2.5">Hora</th>
                <th class="px-4 py-2.5">Paciente</th>
                <th class="px-4 py-2.5">Médico / Especialidad</th>
                <th class="px-4 py-2.5">Estado</th>
                <th class="px-4 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10 text-sm">
              <tr v-for="app in filteredAppointments" :key="app.id" class="transition-colors hover:bg-neutral-800/70">
                <td class="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-white">{{ app.time }}</td>
                <td class="px-4 py-3 font-semibold text-white">{{ app.patientName }}</td>
                <td class="px-4 py-3">
                  <p class="font-medium text-white">{{ app.doctor }}</p>
                  <p class="text-xs text-neutral-400">{{ app.specialty }}</p>
                </td>
                <td class="px-4 py-3">
                  <AppStatusBadge :status="app.statusCode" />
                </td>
                <td class="px-4 py-3 text-right">
                  <button
                    type="button"
                    class="rounded-lg bg-[#6A5ACD]/15 px-2.5 py-1.5 text-xs font-semibold text-[#B8A7FF] transition-colors hover:text-[#E6E1FF]"
                    @click="$emit('view-appointment', app)"
                  >
                    Gestionar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>
  </div>
</template>
