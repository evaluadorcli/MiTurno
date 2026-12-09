<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { roleLabel } from '@/features/auth/portal'
import type { AppointmentStatus } from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import {
  addMinutesToInputValue,
  appointmentDurationMinutes,
  formatAppointmentDateTime,
  managuaInputToIso,
  toManaguaInputValue,
} from '@/features/appointments/utils/appointment-format'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'
import IconClose from '~icons/mdi/close'
import IconArrowRight from '~icons/mdi/arrow-right'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
    appointment: ClinicAppointmentRow | null
    role?: string | null
    busy?: boolean
    detailLoading?: boolean
    actionError?: string
  }>(),
  { role: null, busy: false, detailLoading: false, actionError: '' },
)

const emit = defineEmits<{
  close: []
  'change-status': [payload: { appointment: ClinicAppointmentRow; status: AppointmentStatus }]
  cancel: [payload: { appointment: ClinicAppointmentRow; reason: string }]
  reschedule: [payload: { appointment: ClinicAppointmentRow; startsAt: string; endsAt: string }]
  'notify-reschedule': [payload: { appointment: ClinicAppointmentRow }]
}>()

const cancelReason = ref('')
const rescheduleInput = ref('')
const localError = ref('')

const canManageSchedule = computed(() => props.role !== 'DOCTOR')

const isActive = computed(() =>
  ['PENDING', 'SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'].includes(
    props.appointment?.statusCode ?? '',
  ),
)

const duration = computed(() =>
  props.appointment ? appointmentDurationMinutes(props.appointment) : 30,
)

const rescheduleEndInput = computed(() =>
  rescheduleInput.value
    ? addMinutesToInputValue(rescheduleInput.value, duration.value)
    : '',
)

const rescheduleEndLabel = computed(() => {
  if (!rescheduleEndInput.value) {
    return ''
  }
  return formatAppointmentDateTime(managuaInputToIso(rescheduleEndInput.value))
})

const statusOptions = computed(() =>
  (props.appointment?.allowedTransitions ?? []).map((status) => ({
    value: status,
    label: STATUS_LABELS[status] ?? status,
  })),
)

watch(
  () => [props.isOpen, props.appointment] as const,
  ([isOpen, appointment]) => {
    if (isOpen && appointment) {
      cancelReason.value = ''
      rescheduleInput.value = toManaguaInputValue(appointment.startsAt)
      localError.value = ''
    }
  },
  { immediate: true },
)

function onChangeStatus(status: AppointmentStatus): void {
  if (!props.appointment) {
    return
  }
  localError.value = ''
  emit('change-status', { appointment: props.appointment, status })
}

function onCancel(): void {
  if (!props.appointment) {
    return
  }

  localError.value = ''
  if (cancelReason.value.length > 500) {
    localError.value = 'El motivo no puede superar los 500 caracteres'
    return
  }

  emit('cancel', {
    appointment: props.appointment,
    reason: cancelReason.value.trim(),
  })
}

function onReschedule(): void {
  if (!props.appointment) {
    return
  }

  localError.value = ''
  if (!rescheduleInput.value) {
    localError.value = 'Selecciona la nueva fecha y hora'
    return
  }

  const startsAt = managuaInputToIso(rescheduleInput.value)
  if (new Date(startsAt).getTime() <= Date.now()) {
    localError.value = 'La nueva cita debe programarse en el futuro'
    return
  }

  emit('reschedule', {
    appointment: props.appointment,
    startsAt,
    endsAt: managuaInputToIso(rescheduleEndInput.value),
  })
}
</script>

<template>
  <div
    v-if="isOpen && appointment"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div
      class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-100"
    >
      <div class="bg-gray-900 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10">
        <div>
          <h3 class="font-bold text-lg">Gestión de cita</h3>
          <p class="text-xs text-gray-400">ID: #{{ appointment.code }}</p>
        </div>
        <button class="text-gray-400 hover:text-white p-1" aria-label="Cerrar" @click="emit('close')">
          <IconClose class="h-5 w-5" />
        </button>
      </div>

      <div class="p-6 space-y-6">
        <div class="bg-blue-50 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 class="font-bold text-gray-900 text-lg">{{ appointment.patientName }}</h4>
            <p class="text-xs text-blue-700 font-semibold">
              {{ appointment.specialty }} · {{ appointment.doctor }}
            </p>
          </div>
          <span class="px-3 py-1 bg-blue-600 text-white font-bold text-xs rounded-full self-start">
            {{ appointment.status }}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600">
          <div class="p-3 bg-gray-50 rounded-xl">
            <span class="text-xs text-gray-400 block font-semibold">Horario</span>
            <span class="font-bold text-gray-900">{{ appointment.date }}, {{ appointment.time }}</span>
          </div>
          <div class="p-3 bg-gray-50 rounded-xl">
            <span class="text-xs text-gray-400 block font-semibold">Institución</span>
            <span class="font-bold text-gray-900">{{ appointment.clinic }}</span>
          </div>
          <div class="p-3 bg-gray-50 rounded-xl">
            <span class="text-xs text-gray-400 block font-semibold">Registrada por</span>
            <span class="font-bold text-gray-900">{{ appointment.createdByName }}</span>
            <span class="text-xs text-gray-500 block">{{ appointment.createdByRole }}</span>
          </div>
          <div class="p-3 bg-gray-50 rounded-xl">
            <span class="text-xs text-gray-400 block font-semibold">Registrada el</span>
            <span class="font-bold text-gray-900">{{ formatAppointmentDateTime(appointment.createdAt) }}</span>
          </div>
          <div v-if="appointment.reason" class="p-3 bg-gray-50 rounded-xl sm:col-span-2">
            <span class="text-xs text-gray-400 block font-semibold">Motivo de la consulta</span>
            <span class="text-gray-900">{{ appointment.reason }}</span>
          </div>
          <div v-if="appointment.cancellationReason" class="p-3 bg-red-50 rounded-xl sm:col-span-2">
            <span class="text-xs text-red-500 block font-semibold">Motivo de cancelación</span>
            <span class="text-red-800">{{ appointment.cancellationReason }}</span>
          </div>
        </div>

        <p v-if="detailLoading" class="text-sm text-gray-500" role="status">
          Cargando historial y acciones disponibles…
        </p>

        <p
          v-if="actionError"
          class="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          {{ actionError }}
        </p>

        <p
          v-if="localError"
          class="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          {{ localError }}
        </p>

        <section v-if="!detailLoading">
          <h4 class="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Cambiar estado de la consulta
          </h4>
          <div v-if="statusOptions.length" class="flex flex-wrap gap-2">
            <button
              v-for="option in statusOptions"
              :key="option.value"
              type="button"
              :disabled="busy"
              class="py-2 px-3 rounded-xl text-xs font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-50"
              @click="onChangeStatus(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <p v-else class="text-sm text-gray-500">
            No hay transiciones de estado disponibles para esta cita.
          </p>
        </section>

        <section v-if="!detailLoading && canManageSchedule && isActive">
          <h4 class="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Notificar reagendamiento
          </h4>
          <p class="text-xs text-gray-500 mb-3">
            Envía un aviso por correo y WhatsApp al paciente y al personal sobre el reagendamiento de esta cita.
          </p>
          <button
            type="button"
            :disabled="busy"
            class="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold disabled:opacity-50"
            @click="emit('notify-reschedule', { appointment })"
          >
            Notificar reagendamiento
          </button>
        </section>

        <section v-if="!detailLoading && canManageSchedule && isActive">
          <h4 class="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Reprogramar cita
          </h4>
          <div class="flex flex-col sm:flex-row sm:items-end gap-3">
            <div class="flex-1">
              <label for="clinic-reschedule-start" class="block text-xs font-semibold text-gray-600 mb-1">
                Nueva fecha y hora
              </label>
              <input
                id="clinic-reschedule-start"
                v-model="rescheduleInput"
                type="datetime-local"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              :disabled="busy"
              class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
              @click="onReschedule"
            >
              Reprogramar
            </button>
          </div>
          <p v-if="rescheduleEndLabel" class="text-xs text-gray-500 mt-2">
            La cita conservará {{ duration }} minutos y finalizará el {{ rescheduleEndLabel }}.
          </p>
        </section>

        <section v-if="!detailLoading && canManageSchedule && isActive">
          <h4 class="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Cancelar cita
          </h4>
          <div class="flex flex-col sm:flex-row sm:items-end gap-3">
            <div class="flex-1">
              <label for="clinic-cancel-reason" class="block text-xs font-semibold text-gray-600 mb-1">
                Motivo (opcional)
              </label>
              <input
                id="clinic-cancel-reason"
                v-model="cancelReason"
                type="text"
                maxlength="500"
                placeholder="Indica el motivo de la cancelación"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              :disabled="busy"
              class="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
              @click="onCancel"
            >
              Cancelar cita
            </button>
          </div>
        </section>

        <section v-if="!detailLoading">
          <h4 class="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Historial de cambios
          </h4>
          <div v-if="appointment.history.length" class="space-y-3">
            <article
              v-for="entry in appointment.history"
              :key="entry.id"
              class="border border-gray-100 rounded-xl p-3 bg-gray-50"
            >
              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <p class="text-xs font-semibold text-gray-900">
                  {{ entry.changedBy.username }}
                  <span class="text-gray-400 font-normal">
                    · {{ roleLabel(entry.changedBy.role.name) }}
                  </span>
                </p>
                <p class="text-xs text-gray-500">{{ formatAppointmentDateTime(entry.changedAt) }}</p>
              </div>
              <p class="text-xs text-gray-600 mt-1">
                <template v-if="entry.previousStatus">
                  {{ STATUS_LABELS[entry.previousStatus] }}
                  <IconArrowRight class="mx-1 inline h-3.5 w-3.5 text-gray-400" />
                </template>
                {{ STATUS_LABELS[entry.newStatus] }}
              </p>
              <p v-if="entry.comment" class="text-xs text-gray-500 mt-1">{{ entry.comment }}</p>
            </article>
          </div>
          <p v-else class="text-sm text-gray-500">Aún no hay cambios registrados para esta cita.</p>
        </section>

        <div class="pt-2 border-t border-gray-100 flex justify-end">
          <button
            type="button"
            class="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-black"
            @click="emit('close')"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
