<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import type { Appointment } from '../types'
import { formatAppointmentDate, formatAppointmentTime } from '../utils/appointment-format'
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
  confirm: [reason: string]
}>()

const reason = ref('')
const localError = ref('')

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      reason.value = ''
      localError.value = ''
    }
  },
)

function onConfirm(): void {
  localError.value = ''

  if (reason.value.length > 500) {
    localError.value = 'El motivo no puede superar los 500 caracteres'
    return
  }

  emit('confirm', reason.value.trim())
}
</script>

<template>
  <div
    v-if="isOpen && appointment"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100">
      <div class="bg-gray-900 px-6 py-4 text-white flex items-center justify-between">
        <h3 class="font-bold text-lg">Cancelar cita</h3>
        <button class="text-gray-400 hover:text-white p-1" aria-label="Cerrar" @click="emit('close')">
          <IconClose class="h-5 w-5" />
        </button>
      </div>

      <div class="p-6 space-y-5">
        <div class="bg-red-50 p-4 rounded-2xl">
          <h4 class="font-bold text-gray-900">{{ appointment.professional.specialty?.name ?? 'Consulta médica' }}</h4>
          <p class="text-xs text-red-700 font-medium">
            Dr(a). {{ appointment.professional.firstName }} {{ appointment.professional.lastName }} ·
            {{ appointment.hospital.name }}
          </p>
          <p class="text-xs text-gray-500 mt-1">
            {{ formatAppointmentDate(appointment.startsAt) }} a las
            {{ formatAppointmentTime(appointment.startsAt) }}
          </p>
        </div>

        <div>
          <label for="cancel-reason" class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Motivo (opcional)
          </label>
          <textarea
            id="cancel-reason"
            v-model="reason"
            rows="3"
            maxlength="500"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            placeholder="Indica el motivo de la cancelación"
          />
        </div>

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
          <BaseButton buttonText="Volver" variant="outline" @click="emit('close')" />
          <BaseButton
            buttonText="Confirmar cancelación"
            variant="dark"
            :disabled="submitting"
            @click="onConfirm"
          />
        </div>
      </div>
    </div>
  </div>
</template>
