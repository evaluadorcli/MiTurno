<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import type { Appointment } from '../types'
import {
  addMinutesToInputValue,
  appointmentDurationMinutes,
  formatAppointmentDate,
  formatAppointmentTime,
  managuaInputToIso,
  toManaguaInputValue,
} from '../utils/appointment-format'
import IconClose from '~icons/mdi/close'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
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

const startInput = ref('')
const localError = ref('')

const duration = computed(() =>
  props.appointment ? appointmentDurationMinutes(props.appointment) : 30,
)

const endInput = computed(() =>
  startInput.value ? addMinutesToInputValue(startInput.value, duration.value) : '',
)

const endLabel = computed(() => {
  if (!endInput.value) {
    return ''
  }
  const iso = managuaInputToIso(endInput.value)
  return `${formatAppointmentDate(iso)} a las ${formatAppointmentTime(iso)}`
})

watch(
  () => [props.isOpen, props.appointment] as const,
  ([isOpen, appointment]) => {
    if (isOpen && appointment) {
      startInput.value = toManaguaInputValue(appointment.startsAt)
      localError.value = ''
    }
  },
  { immediate: true },
)

function onSubmit(): void {
  localError.value = ''

  if (!startInput.value) {
    localError.value = 'Selecciona la nueva fecha y hora'
    return
  }

  const startsAt = managuaInputToIso(startInput.value)
  if (new Date(startsAt).getTime() <= Date.now()) {
    localError.value = 'La nueva cita debe programarse en el futuro'
    return
  }

  emit('submit', {
    startsAt,
    endsAt: managuaInputToIso(endInput.value),
  })
}
</script>

<template>
  <div
    v-if="isOpen && appointment"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100">
      <div class="bg-gray-900 px-6 py-4 text-white flex items-center justify-between">
        <h3 class="font-bold text-lg">Reprogramar cita</h3>
        <button class="text-gray-400 hover:text-white p-1" aria-label="Cerrar" @click="emit('close')">
          <IconClose class="h-5 w-5" />
        </button>
      </div>

      <form class="p-6 space-y-5" @submit.prevent="onSubmit">
        <div class="bg-emerald-50 p-4 rounded-2xl">
          <h4 class="font-bold text-gray-900">{{ appointment.professional.specialty?.name ?? 'Consulta médica' }}</h4>
          <p class="text-xs text-emerald-700 font-medium">
            Dr(a). {{ appointment.professional.firstName }} {{ appointment.professional.lastName }} ·
            {{ appointment.hospital.name }}
          </p>
          <p class="text-xs text-gray-500 mt-1">
            Actualmente: {{ formatAppointmentDate(appointment.startsAt) }} a las
            {{ formatAppointmentTime(appointment.startsAt) }}
          </p>
        </div>

        <div>
          <label for="reschedule-start" class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Nueva fecha y hora
          </label>
          <input
            id="reschedule-start"
            v-model="startInput"
            type="datetime-local"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <p v-if="endLabel" class="text-xs text-gray-500">
          La cita conservará una duración de {{ duration }} minutos y finalizará el {{ endLabel }}.
        </p>

        <p
          v-if="localError"
          class="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          {{ localError }}
        </p>

        <p
          v-if="error"
          class="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          {{ error }}
        </p>

        <div class="flex justify-end space-x-3 pt-2">
          <BaseButton buttonText="Cancelar" variant="outline" @click="emit('close')" />
          <BaseButton
            buttonText="Confirmar reprogramación"
            type="submit"
            :disabled="submitting"
          />
        </div>
      </form>
    </div>
  </div>
</template>
