<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppDrawer from '@/components/ui/AppDrawer.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import AppTimeline from '@/components/ui/AppTimeline.vue'
import type { AppointmentStatus } from '@/features/appointments/types'
import {
  addMinutesToInputValue,
  appointmentDurationMinutes,
  formatAppointmentDateTime,
  managuaInputToIso,
  toManaguaInputValue,
} from '@/features/appointments/utils/appointment-format'
import {
  APPOINTMENT_STATUS_META,
  transitionLabel,
} from '@/features/appointments/utils/appointment-status'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconCheckCircle from '~icons/mdi/check-circle'
import IconCloseCircle from '~icons/mdi/close-circle'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'
import IconStethoscope from '~icons/mdi/stethoscope'

const props = withDefaults(
  defineProps<{
    open: boolean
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
    label: transitionLabel(props.appointment?.statusCode ?? status, status),
    description: APPOINTMENT_STATUS_META[status].description,
  })),
)

watch(
  () => [props.open, props.appointment] as const,
  ([open, appointment]) => {
    if (open && appointment) {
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
  <AppDrawer
    :open="open"
    title="Gestión de cita"
    :description="appointment ? `Código ${appointment.code}` : ''"
    size="lg"
    @close="emit('close')"
  >
    <div v-if="appointment" class="space-y-6">
      <section class="rounded-2xl bg-sky-500/10 p-4 ring-1 ring-sky-500/30">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="flex items-start gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-neutral-900 text-sky-400 shadow-sm"
            >
              <IconStethoscope class="h-6 w-6" />
            </div>
            <div class="min-w-0">
              <h3 class="text-lg font-bold text-white">{{ appointment.patientName }}</h3>
              <p class="text-sm font-medium text-sky-300">
                {{ appointment.specialty }} · {{ appointment.doctor }}
              </p>
            </div>
          </div>
          <AppStatusBadge :status="appointment.statusCode" clinic />
        </div>
      </section>

      <section class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div class="rounded-xl bg-neutral-950 p-3">
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
            <IconCalendarClock class="h-4 w-4" />
            Horario
          </p>
          <p class="mt-1 font-semibold text-white">
            {{ appointment.date }}, {{ appointment.time }}
          </p>
        </div>
        <div class="rounded-xl bg-neutral-950 p-3">
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
            <IconMapMarkerOutline class="h-4 w-4" />
            Clínica
          </p>
          <p class="mt-1 font-semibold text-white">{{ appointment.clinic }}</p>
        </div>
        <div class="rounded-xl bg-neutral-950 p-3">
          <p class="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Registrada por
          </p>
          <p class="mt-1 font-semibold text-white">{{ appointment.createdByName }}</p>
          <p class="text-xs text-neutral-400">{{ appointment.createdByRole }}</p>
        </div>
        <div class="rounded-xl bg-neutral-950 p-3">
          <p class="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Registrada el
          </p>
          <p class="mt-1 font-semibold text-white">
            {{ formatAppointmentDateTime(appointment.createdAt) }}
          </p>
        </div>
        <div v-if="appointment.reason" class="rounded-xl bg-neutral-950 p-3 sm:col-span-2">
          <p class="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Motivo de la consulta
          </p>
          <p class="mt-1 leading-relaxed text-neutral-200">{{ appointment.reason }}</p>
        </div>
        <div
          v-if="appointment.cancellationReason"
          class="rounded-xl bg-rose-500/10 p-3 ring-1 ring-rose-500/30 sm:col-span-2"
        >
          <p class="text-xs font-semibold uppercase tracking-wide text-rose-400">
            Motivo de cancelación
          </p>
          <p class="mt-1 leading-relaxed text-rose-300">
            {{ appointment.cancellationReason }}
          </p>
        </div>
      </section>

      <p v-if="detailLoading" class="text-sm text-neutral-400" role="status">
        Cargando historial y acciones disponibles…
      </p>

      <AppAlert v-if="actionError" tone="danger">{{ actionError }}</AppAlert>
      <AppAlert v-if="localError" tone="danger">{{ localError }}</AppAlert>

      <section v-if="!detailLoading">
        <h4 class="mb-2 text-sm font-bold text-white">Cambiar estado de la consulta</h4>
        <div v-if="statusOptions.length" class="grid gap-2 sm:grid-cols-2">
          <button
            v-for="option in statusOptions"
            :key="option.value"
            type="button"
            :disabled="busy"
            class="rounded-xl border border-[#6A5ACD]/20 bg-neutral-900 p-3 text-left transition hover:border-[#B8A7FF] hover:bg-[#6A5ACD]/15 disabled:opacity-50"
            @click="onChangeStatus(option.value)"
          >
            <span class="flex items-center gap-2 text-sm font-semibold text-white">
              <IconCheckCircle class="h-4 w-4 text-[#B8A7FF]" />
              {{ option.label }}
            </span>
            <span class="mt-0.5 block text-xs text-neutral-400">{{ option.description }}</span>
          </button>
        </div>
        <p v-else class="text-sm text-neutral-400">
          No hay transiciones de estado disponibles para esta cita.
        </p>
      </section>

      <section v-if="!detailLoading && canManageSchedule && isActive">
        <h4 class="mb-2 text-sm font-bold text-white">Notificar reagendamiento</h4>
        <p class="mb-3 text-xs leading-relaxed text-neutral-400">
          Envía un aviso por correo y WhatsApp al paciente y al personal sobre el
          reagendamiento de esta cita.
        </p>
        <button
          type="button"
          :disabled="busy"
          class="app-btn-secondary"
          @click="emit('notify-reschedule', { appointment })"
        >
          <IconCalendarClock class="h-4 w-4" />
          Notificar reagendamiento
        </button>
      </section>

      <section v-if="!detailLoading && canManageSchedule && isActive">
        <h4 class="mb-2 text-sm font-bold text-white">Reprogramar cita</h4>
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div class="flex-1">
            <label for="clinic-reschedule-start" class="app-label">
              Nueva fecha y hora
            </label>
            <input
              id="clinic-reschedule-start"
              v-model="rescheduleInput"
              type="datetime-local"
              class="app-input"
            />
          </div>
          <button type="button" :disabled="busy" class="app-btn-primary" @click="onReschedule">
            Reprogramar
          </button>
        </div>
        <p v-if="rescheduleEndLabel" class="mt-2 text-xs text-neutral-400">
          La cita conservará {{ duration }} minutos y finalizará el
          {{ rescheduleEndLabel }}.
        </p>
      </section>

      <section v-if="!detailLoading && canManageSchedule && isActive">
        <h4 class="mb-2 text-sm font-bold text-white">Cancelar cita</h4>
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div class="flex-1">
            <label for="clinic-cancel-reason" class="app-label">Motivo (opcional)</label>
            <input
              id="clinic-cancel-reason"
              v-model="cancelReason"
              type="text"
              maxlength="500"
              class="app-input"
              placeholder="Indica el motivo de la cancelación"
            />
          </div>
          <button type="button" :disabled="busy" class="app-btn-danger" @click="onCancel">
            <IconCloseCircle class="h-4 w-4" />
            Cancelar cita
          </button>
        </div>
      </section>

      <section v-if="!detailLoading">
        <h4 class="mb-3 text-sm font-bold text-white">Historial de cambios</h4>
        <AppTimeline :entries="appointment.history" clinic />
      </section>
    </div>

    <template #footer>
      <button type="button" class="app-btn-secondary" @click="emit('close')">
        Cerrar
      </button>
    </template>
  </AppDrawer>
</template>
