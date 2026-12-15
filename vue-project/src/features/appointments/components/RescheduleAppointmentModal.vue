<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { ApiError } from '@/services/http'
import { appointmentsService } from '../services/appointments.service'
import type { Appointment, AvailabilitySlot } from '../types'
import {
  formatAppointmentDate,
  formatAppointmentTime,
  toManaguaInputValue,
} from '../utils/appointment-format'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconCheckCircle from '~icons/mdi/check-circle'
import IconClockOutline from '~icons/mdi/clock-outline'

const props = withDefaults(
  defineProps<{
    open: boolean
    appointment: Appointment | null
    submitting: boolean
    error?: string
  }>(),
  { error: '' },
)

const emit = defineEmits<{
  close: []
  submit: [payload: { startsAt: string; endsAt: string }]
}>()

const date = ref('')
const slots = ref<AvailabilitySlot[]>([])
const selectedStartsAt = ref('')
const loadingSlots = ref(false)
const slotsError = ref('')
const localError = ref('')
let requestId = 0

const minDate = todayInManagua()

const selectedSlot = computed(
  () => slots.value.find((slot) => slot.startsAt === selectedStartsAt.value) ?? null,
)

const currentLabel = computed(() => {
  if (!props.appointment) {
    return ''
  }
  return `${formatAppointmentDate(props.appointment.startsAt)} · ${formatAppointmentTime(props.appointment.startsAt)}`
})

const selectedLabel = computed(() => {
  if (!selectedSlot.value) {
    return ''
  }
  return `${formatAppointmentDate(selectedSlot.value.startsAt)} · ${formatAppointmentTime(selectedSlot.value.startsAt)}`
})

watch(
  () => [props.open, props.appointment] as const,
  ([open, appointment]) => {
    if (open && appointment) {
      date.value = toManaguaInputValue(appointment.startsAt).slice(0, 10)
      selectedStartsAt.value = ''
      localError.value = ''
      slotsError.value = ''
      void loadSlots()
    }
  },
  { immediate: true },
)

async function loadSlots(): Promise<void> {
  const currentRequest = ++requestId
  slots.value = []
  selectedStartsAt.value = ''
  slotsError.value = ''

  if (!props.appointment || !date.value) {
    loadingSlots.value = false
    return
  }

  loadingSlots.value = true

  try {
    const result = await appointmentsService.listAvailabilitySlots({
      hospitalId: props.appointment.hospitalId,
      professionalId: props.appointment.professionalId,
      date: date.value,
    })
    if (currentRequest === requestId) {
      slots.value = result.slots
    }
  } catch (exception) {
    if (currentRequest === requestId) {
      slotsError.value =
        exception instanceof ApiError
          ? exception.message
          : 'No se pudieron consultar los horarios disponibles'
    }
  } finally {
    if (currentRequest === requestId) {
      loadingSlots.value = false
    }
  }
}

function onDateChange(): void {
  void loadSlots()
}

function onSubmit(): void {
  localError.value = ''

  if (!selectedSlot.value) {
    localError.value = 'Selecciona un horario disponible'
    return
  }

  emit('submit', {
    startsAt: selectedSlot.value.startsAt,
    endsAt: selectedSlot.value.endsAt,
  })
}

function todayInManagua(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )

  return `${values.year}-${values.month}-${values.day}`
}
</script>

<template>
  <AppModal
    :open="open"
    title="Reprogramar cita"
    description="Elige una fecha y uno de los horarios disponibles con el mismo profesional."
    size="md"
    :close-on-backdrop="!submitting"
    :close-on-esc="!submitting"
    @close="emit('close')"
  >
    <div v-if="appointment" class="space-y-5">
      <section class="rounded-2xl bg-[#6A5ACD]/15 p-4 ring-1 ring-[#6A5ACD]/20">
        <div class="flex items-start gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-900 text-[#B8A7FF] shadow-sm"
          >
            <IconCalendarClock class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <h4 class="font-bold text-white">
              {{ appointment.professional.specialty?.name ?? 'Consulta médica' }}
            </h4>
            <p class="text-xs font-medium text-[#B8A7FF]">
              Dr(a). {{ appointment.professional.firstName }}
              {{ appointment.professional.lastName }} · {{ appointment.hospital.name }}
            </p>
            <p class="mt-1 text-xs text-neutral-400">
              Cita actual: {{ currentLabel }}
            </p>
          </div>
        </div>
      </section>

      <div>
        <label for="reschedule-date" class="app-label">Nueva fecha</label>
        <input
          id="reschedule-date"
          v-model="date"
          type="date"
          :min="minDate"
          class="app-input"
          @change="onDateChange"
        />
      </div>

      <section>
        <div class="mb-2 flex items-center justify-between gap-3">
          <h4 class="text-sm font-bold text-white">Horarios disponibles</h4>
          <span v-if="loadingSlots" class="text-xs text-neutral-400" role="status">
            Consultando…
          </span>
        </div>

        <p v-if="loadingSlots" class="rounded-xl border border-[#6A5ACD]/20 bg-neutral-950 p-4 text-sm text-neutral-400">
          Buscando espacios disponibles para esta fecha.
        </p>

        <AppAlert v-else-if="slotsError" tone="danger">{{ slotsError }}</AppAlert>

        <p
          v-else-if="slots.length === 0"
          class="rounded-xl border border-[#6A5ACD]/20 bg-neutral-950 p-4 text-sm text-neutral-400"
        >
          No hay horarios disponibles para esta fecha. Prueba con otro día.
        </p>

        <div v-else class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            v-for="slot in slots"
            :key="slot.startsAt"
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition"
            :class="
              selectedStartsAt === slot.startsAt
                ? 'border-[#6A5ACD] bg-[#6A5ACD] text-white shadow-sm'
                : 'border-[#6A5ACD]/20 bg-neutral-900 text-neutral-200 hover:border-[#B8A7FF] hover:bg-[#6A5ACD]/15'
            "
            :aria-pressed="selectedStartsAt === slot.startsAt"
            @click="selectedStartsAt = slot.startsAt"
          >
            <IconClockOutline class="h-4 w-4" />
            {{ formatAppointmentTime(slot.startsAt) }}
          </button>
        </div>
      </section>

      <div
        v-if="selectedSlot"
        class="flex items-start gap-2 rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 p-3 text-sm text-[#E6E1FF]"
      >
        <IconCheckCircle class="mt-0.5 h-4 w-4 shrink-0 text-[#B8A7FF]" />
        <p>
          Nueva cita: <strong>{{ selectedLabel }}</strong>
        </p>
      </div>

      <AppAlert v-if="localError" tone="danger">{{ localError }}</AppAlert>
      <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>
    </div>

    <template #footer>
      <button
        type="button"
        class="app-btn-secondary"
        :disabled="submitting"
        @click="emit('close')"
      >
        Volver
      </button>
      <button
        type="button"
        class="app-btn-primary"
        :disabled="submitting || !selectedSlot"
        @click="onSubmit"
      >
        {{ submitting ? 'Reprogramando…' : 'Confirmar reprogramación' }}
      </button>
    </template>
  </AppModal>
</template>
