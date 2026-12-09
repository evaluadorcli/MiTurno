<script setup lang="ts">
import IconTimerOutline from '~icons/mdi/timer-outline'
import type { AppointmentStatus } from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'

const props = withDefaults(
  defineProps<{
    appointments: ClinicAppointmentRow[]
    canManage?: boolean
  }>(),
  { canManage: true },
)

const emit = defineEmits<{
  'change-status': [payload: { appointment: ClinicAppointmentRow; status: AppointmentStatus }]
}>()

function waitMinutes(appointment: ClinicAppointmentRow): number {
  const diff = Date.now() - new Date(appointment.startsAt).getTime()
  return Math.max(0, Math.round(diff / 60000))
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Sala de Espera Activa</h2>
        <p class="text-sm text-gray-500">
          Citas de hoy y flujo de pacientes en recepción.
        </p>
      </div>

      <div class="flex items-center space-x-3 text-xs">
        <span class="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg font-semibold border border-red-100">
          <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
          <span>> 30 min (Alerta)</span>
        </span>
        <span class="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg font-semibold border border-emerald-100">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>Tiempo óptimo</span>
        </span>
      </div>
    </div>

    <div
      v-if="appointments.length === 0"
      class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500"
    >
      No hay citas programadas para hoy.
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="appointment in appointments"
        :key="appointment.id"
        :class="[
          'bg-white rounded-3xl p-6 shadow-xs border transition-all flex flex-col justify-between space-y-4',
          waitMinutes(appointment) > 30 && appointment.statusCode !== 'COMPLETED'
            ? 'border-red-200 ring-2 ring-red-500/20'
            : 'border-gray-100',
        ]"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span
              :class="[
                'text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1',
                waitMinutes(appointment) > 30 && appointment.statusCode !== 'COMPLETED'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-blue-100 text-blue-700',
              ]"
            >
              <IconTimerOutline class="h-3.5 w-3.5" />
              Espera: {{ waitMinutes(appointment) }} min
            </span>
            <span class="text-xs font-semibold text-gray-500">{{ appointment.status }}</span>
          </div>

          <div>
            <h3 class="font-extrabold text-gray-900 text-lg">{{ appointment.patientName }}</h3>
            <p class="text-xs text-gray-500">Cita: {{ appointment.time }} · {{ appointment.date }}</p>
          </div>

          <div class="bg-gray-50 p-3 rounded-2xl text-xs space-y-1">
            <p class="font-bold text-gray-900">{{ appointment.doctor }}</p>
            <p class="text-gray-500">{{ appointment.specialty }}</p>
          </div>
        </div>

        <div class="pt-4 border-t border-gray-100">
          <label class="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
            Cambiar estado
          </label>
          <div v-if="canManage && appointment.allowedTransitions.length" class="grid grid-cols-2 gap-1.5">
            <button
              v-for="status in appointment.allowedTransitions"
              :key="status"
              type="button"
              class="py-1.5 px-2 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 hover:bg-blue-600 hover:text-white transition-all"
              @click="emit('change-status', { appointment, status })"
            >
              {{ STATUS_LABELS[status] ?? status }}
            </button>
          </div>
          <p v-else class="text-xs text-gray-500">Sin acciones disponibles.</p>
        </div>
      </div>
    </div>
  </div>
</template>
