<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AppointmentStatus } from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'

const props = withDefaults(
  defineProps<{
    appointments: ClinicAppointmentRow[]
    loading?: boolean
    canCreate?: boolean
  }>(),
  { loading: false, canCreate: true },
)

defineEmits<{
  'view-appointment': [appointment: ClinicAppointmentRow]
  'new-appointment': []
}>()

const search = ref('')
const statusFilter = ref<AppointmentStatus | ''>('')
const dateFilter = ref('')

const filteredAppointments = computed(() => {
  const term = search.value.trim().toLowerCase()

  return props.appointments.filter((appointment) => {
    if (statusFilter.value && appointment.statusCode !== statusFilter.value) {
      return false
    }
    if (dateFilter.value && appointment.dateKey !== dateFilter.value) {
      return false
    }
    if (!term) {
      return true
    }

    return [
      appointment.code,
      appointment.patientName,
      appointment.doctor,
      appointment.specialty,
      appointment.createdByName,
    ].some((value) => value.toLowerCase().includes(term))
  })
})

const hasFilters = computed(
  () => Boolean(search.value.trim() || statusFilter.value || dateFilter.value),
)

function clearFilters(): void {
  search.value = ''
  statusFilter.value = ''
  dateFilter.value = ''
}

function statusClass(status: AppointmentStatus): string {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
    case 'PENDING':
    case 'SCHEDULED':
      return 'bg-amber-500/15 text-amber-300'
    case 'IN_PROGRESS':
      return 'bg-violet-500/10 text-violet-300'
    case 'COMPLETED':
      return 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
    case 'NO_SHOW':
      return 'bg-orange-500/10 text-orange-300'
    case 'CANCELLED':
      return 'bg-rose-500/15 text-rose-300'
    default:
      return 'bg-neutral-800 text-neutral-200'
  }
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-white sm:text-2xl">Gestión de Citas</h2>
      </div>
      <button
        v-if="canCreate"
        class="w-full rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7c6dd8] sm:w-auto"
        @click="$emit('new-appointment')"
      >
        + Nueva Cita
      </button>
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 p-4 sm:p-5">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Buscar paciente, médico o registro"
          class="px-4 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        />
        <select
          v-model="statusFilter"
          class="px-3 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        >
          <option value="">Todos los estados</option>
          <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
        <input
          v-model="dateFilter"
          type="date"
          class="px-3 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        />
        <button
          type="button"
          :disabled="!hasFilters"
          class="px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 text-sm font-semibold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40"
          @click="clearFilters"
        >
          Limpiar filtros
        </button>
      </div>
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="flex items-center justify-between border-b border-[#6A5ACD]/20 px-4 py-4 sm:px-6">
        <h3 class="font-bold text-white">
          Citas de la institución
          <span class="text-sm font-medium text-neutral-400">({{ filteredAppointments.length }})</span>
        </h3>
        <span v-if="loading" class="text-xs font-semibold text-[#B8A7FF]" role="status">
          Actualizando…
        </span>
      </div>

      <div v-if="!filteredAppointments.length" class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12">
        {{ hasFilters ? 'No hay citas que coincidan con los filtros.' : 'No hay citas registradas.' }}
      </div>

      <div v-else>
        <ul class="divide-y divide-white/10 lg:hidden">
          <li v-for="app in filteredAppointments" :key="app.id" class="space-y-3 px-4 py-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-neutral-500">#{{ app.code }}</p>
                <p class="mt-0.5 truncate font-bold text-white">{{ app.patientName }}</p>
              </div>
              <span
                :class="[
                  'shrink-0 rounded-full px-3 py-1 text-xs font-semibold',
                  statusClass(app.statusCode),
                ]"
              >
                {{ app.status }}
              </span>
            </div>

            <div>
              <p class="text-sm font-medium text-white">{{ app.doctor }}</p>
              <p class="text-xs text-neutral-400">{{ app.specialty }}</p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
              <span>{{ app.date }}, {{ app.time }}</span>
              <span>Registró: {{ app.createdByName }}</span>
            </div>

            <button
              class="w-full rounded-lg border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-3 py-2 text-xs font-semibold text-[#B8A7FF] transition-colors hover:bg-[#6A5ACD]/25"
              @click="$emit('view-appointment', app)"
            >
              Gestionar
            </button>
          </li>
        </ul>

        <div class="hidden overflow-x-auto lg:block">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-neutral-950 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-[#6A5ACD]/20"
            >
              <th class="py-3.5 px-6">ID Cita</th>
              <th class="py-3.5 px-6">Paciente</th>
              <th class="py-3.5 px-6">Especialista</th>
              <th class="py-3.5 px-6">Fecha y Hora</th>
              <th class="py-3.5 px-6">Estado</th>
              <th class="py-3.5 px-6">Registrada por</th>
              <th class="py-3.5 px-6 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10 text-sm">
            <tr
              v-for="app in filteredAppointments"
              :key="app.id"
              class="hover:bg-neutral-800 transition-colors"
            >
              <td class="py-4 px-6 font-bold text-white">#{{ app.code }}</td>
              <td class="py-4 px-6 font-semibold text-white">{{ app.patientName }}</td>
              <td class="py-4 px-6">
                <p class="font-medium text-white">{{ app.doctor }}</p>
                <p class="text-xs text-neutral-400">{{ app.specialty }}</p>
              </td>
              <td class="py-4 px-6 text-neutral-300">{{ app.date }}, {{ app.time }}</td>
              <td class="py-4 px-6">
                <span
                  :class="[
                    'text-xs font-semibold px-3 py-1 rounded-full inline-block',
                    statusClass(app.statusCode),
                  ]"
                >
                  {{ app.status }}
                </span>
              </td>
              <td class="py-4 px-6">
                <p class="font-medium text-white">{{ app.createdByName }}</p>
                <p class="text-xs text-neutral-400">{{ app.createdByRole }}</p>
              </td>
              <td class="py-4 px-6 text-right">
                <button
                  class="text-[#B8A7FF] hover:underline font-semibold text-xs"
                  @click="$emit('view-appointment', app)"
                >
                  Gestionar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    </div>
  </div>
</template>
