<script setup lang="ts">
import { ref, watch } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import type { Appointment } from '../types'
import { formatAppointmentDate, formatAppointmentTime } from '../utils/appointment-format'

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
  confirm: [reason: string]
}>()

const reason = ref('')
const localError = ref('')

watch(
  () => props.open,
  (open) => {
    if (open) {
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
  <AppModal
    :open="open"
    title="Cancelar cita"
    description="Esta acción no se puede deshacer."
    size="sm"
    tone="danger"
    :close-on-backdrop="!submitting"
    :close-on-esc="!submitting"
    @close="emit('close')"
  >
    <div v-if="appointment" class="space-y-5">
      <div class="rounded-2xl bg-rose-500/10 p-4 ring-1 ring-rose-500/30">
        <h4 class="font-bold text-white">
          {{ appointment.professional.specialty?.name ?? 'Consulta médica' }}
        </h4>
        <p class="text-xs font-medium text-rose-300">
          Dr(a). {{ appointment.professional.firstName }}
          {{ appointment.professional.lastName }} · {{ appointment.hospital.name }}
        </p>
        <p class="mt-1 text-xs text-neutral-400">
          {{ formatAppointmentDate(appointment.startsAt) }} a las
          {{ formatAppointmentTime(appointment.startsAt) }}
        </p>
      </div>

      <div>
        <label for="cancel-reason" class="app-label">Motivo (opcional)</label>
        <textarea
          id="cancel-reason"
          v-model="reason"
          rows="3"
          maxlength="500"
          class="app-input resize-none"
          placeholder="Indica el motivo de la cancelación"
        />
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
        class="app-btn-danger"
        :disabled="submitting"
        @click="onConfirm"
      >
        {{ submitting ? 'Cancelando…' : 'Confirmar cancelación' }}
      </button>
    </template>
  </AppModal>
</template>
