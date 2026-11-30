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
      return 'bg-blue-100 text-blue-700'
    case 'PENDING':
    case 'SCHEDULED':
      return 'bg-amber-100 text-amber-700'
    case 'IN_PROGRESS':
      return 'bg-purple-100 text-purple-700'
    case 'COMPLETED':
      return 'bg-emerald-100 text-emerald-700'
    case 'NO_SHOW':
      return 'bg-orange-100 text-orange-700'
    case 'CANCELLED':
      return 'bg-red-100 text-red-700'
    default:
      return 'bg-gray-100 text-gray-700'
  }
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Gestión de Citas</h2>
        <p class="text-sm text-gray-500">
          Consulta, reprograma, confirma o cancela citas médicas de la clínica.
        </p>
      </div>
      <button
        v-if="canCreate"
        class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
        @click="$emit('new-appointment')"
      >
        + Nueva Cita
      </button>
    </div>

    <div class="bg-white rounded-3xl shadow-xs border border-gray-100 p-4 sm:p-5">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Buscar paciente, médico o registro"
          class="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          v-model="statusFilter"
          class="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos los estados</option>
          <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
        <input
          v-model="dateFilter"
          type="date"
          class="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="button"
          :disabled="!hasFilters"
          class="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          @click="clearFilters"
        >
          Limpiar filtros
        </button>
      </div>
    </div>

    <div class="bg-white rounded-3xl shadow-xs border border-gray-100 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 class="font-bold text-gray-900">
          Citas de la institución
          <span class="text-sm font-medium text-gray-500">({{ filteredAppointments.length }})</span>
        </h3>
        <span v-if="loading" class="text-xs font-semibold text-blue-600" role="status">
          Actualizando…
        </span>
      </div>

      <div v-if="!filteredAppointments.length" class="px-6 py-12 text-center text-sm text-gray-500">
        {{ hasFilters ? 'No hay citas que coincidan con los filtros.' : 'No hay citas registradas.' }}
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100"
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
          <tbody class="divide-y divide-gray-100 text-sm">
            <tr
              v-for="app in filteredAppointments"
              :key="app.id"
              class="hover:bg-gray-50 transition-colors"
            >
              <td class="py-4 px-6 font-bold text-gray-900">#{{ app.code }}</td>
              <td class="py-4 px-6 font-semibold text-gray-900">{{ app.patientName }}</td>
              <td class="py-4 px-6">
                <p class="font-medium text-gray-900">{{ app.doctor }}</p>
                <p class="text-xs text-gray-500">{{ app.specialty }}</p>
              </td>
              <td class="py-4 px-6 text-gray-600">{{ app.date }}, {{ app.time }}</td>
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
                <p class="font-medium text-gray-900">{{ app.createdByName }}</p>
                <p class="text-xs text-gray-500">{{ app.createdByRole }}</p>
              </td>
              <td class="py-4 px-6 text-right">
                <button
                  class="text-blue-600 hover:underline font-semibold text-xs"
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
</template>
