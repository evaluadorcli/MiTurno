<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Appointment, AvailabilitySlot } from '@/features/appointments/types'
import { formatAppointmentTime } from '@/features/appointments/utils/appointment-format'
import { todayDateKey } from '@/features/clinic/composables/useClinicAppointments'
import { useClinicAppointmentForm } from '@/features/clinic/composables/useClinicAppointmentForm'
import { patientFullName, type Patient } from '@/features/patients/types'
import { professionalFullName } from '@/features/professionals/types'
import IconClose from '~icons/mdi/close'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
  created: [appointment: Appointment]
}>()

const {
  requiresHospitalAssignment,
  patients,
  professionals,
  slots,
  patientSearch,
  loadingOptions,
  loadingSlots,
  submitting,
  error,
  filteredPatients,
  loadOptions,
  loadAvailability,
  createAppointment,
  resetAvailability,
} = useClinicAppointmentForm()

const form = reactive({
  patientId: '',
  professionalId: '',
  date: todayDateKey(),
  reason: '',
})

const selectedSlot = ref<AvailabilitySlot | null>(null)
const localError = ref('')
const minDate = computed(() => todayDateKey())

const canSubmit = computed(
  () =>
    Boolean(
      form.patientId &&
        form.professionalId &&
        form.date &&
        selectedSlot.value,
    ) && !submitting.value && !requiresHospitalAssignment.value,
)

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      form.patientId = ''
      form.professionalId = ''
      form.date = todayDateKey()
      form.reason = ''
      patientSearch.value = ''
      selectedSlot.value = null
      localError.value = ''
      void loadOptions(true)
    } else {
      resetAvailability()
      selectedSlot.value = null
    }
  },
  { immediate: true },
)

watch(
  [() => form.professionalId, () => form.date],
  ([professionalId, date]) => {
    if (!props.isOpen) {
      return
    }
    selectedSlot.value = null
    localError.value = ''
    void loadAvailability(professionalId, date)
  },
)

function patientOptionLabel(patient: Patient): string {
  const name = patientFullName(patient)
  return patient.nationalId ? `${name} — ${patient.nationalId}` : name
}

function selectSlot(slot: AvailabilitySlot): void {
  selectedSlot.value = slot
  localError.value = ''
}

function close(): void {
  emit('close')
}

async function submit(): Promise<void> {
  if (!selectedSlot.value) {
    localError.value = 'Selecciona un horario disponible.'
    return
  }
  if (!canSubmit.value) {
    localError.value = 'Completa el paciente, el profesional y la fecha.'
    return
  }

  localError.value = ''

  try {
    const appointment = await createAppointment({
      patientId: form.patientId,
      professionalId: form.professionalId,
      startsAt: selectedSlot.value.startsAt,
      endsAt: selectedSlot.value.endsAt,
      reason: form.reason.trim() || undefined,
    })
    emit('created', appointment)
  } catch {
    localError.value = ''
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100">
      <div class="bg-blue-600 px-6 py-4 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg">Programar Nueva Cita Médica</h3>
          <p class="text-xs text-blue-100">
            Selecciona al paciente, el profesional y un horario disponible.
          </p>
        </div>
        <button class="text-white/80 hover:text-white" type="button" aria-label="Cerrar" @click="close">
          <IconClose class="h-5 w-5" />
        </button>
      </div>

      <form class="p-6 space-y-5" @submit.prevent="submit">
        <div
          v-if="requiresHospitalAssignment"
          class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          role="status"
        >
          Tu usuario administrador general no tiene una clínica asignada. La creación de citas
          requiere una institución. Usa una cuenta institucional de prueba para agendar.
        </div>

        <div
          v-if="error || localError"
          class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {{ error || localError }}
        </div>

        <div class="space-y-2">
          <label class="block text-xs font-semibold text-gray-600 uppercase">Paciente</label>
          <input
            v-model="patientSearch"
            type="search"
            placeholder="Buscar por nombre, documento, teléfono o correo"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            v-model="form.patientId"
            required
            :disabled="loadingOptions"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          >
            <option value="">
              {{ loadingOptions ? 'Cargando pacientes…' : 'Selecciona un paciente' }}
            </option>
            <option v-for="patient in filteredPatients" :key="patient.id" :value="patient.id">
              {{ patientOptionLabel(patient) }}
            </option>
          </select>
          <p
            v-if="!loadingOptions && patients.length === 0"
            class="text-xs text-amber-700"
          >
            No hay pacientes registrados. Registra uno desde el directorio de pacientes.
          </p>
          <p
            v-else-if="!loadingOptions && filteredPatients.length === 0"
            class="text-xs text-gray-500"
          >
            No hay pacientes que coincidan con la búsqueda.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Profesional
            </label>
            <select
              v-model="form.professionalId"
              required
              :disabled="loadingOptions"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            >
              <option value="">
                {{ loadingOptions ? 'Cargando profesionales…' : 'Selecciona un profesional' }}
              </option>
              <option
                v-for="professional in professionals"
                :key="professional.id"
                :value="professional.id"
              >
                Dr(a). {{ professionalFullName(professional) }} — {{ professional.specialty.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">Fecha</label>
            <input
              v-model="form.date"
              type="date"
              required
              :min="minDate"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="block text-xs font-semibold text-gray-600 uppercase">
              Horarios disponibles
            </label>
            <span v-if="loadingSlots" class="text-xs font-medium text-blue-600" role="status">
              Consultando…
            </span>
          </div>

          <div
            v-if="!form.professionalId || !form.date"
            class="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500"
          >
            Selecciona un profesional y una fecha para consultar la disponibilidad.
          </div>
          <div
            v-else-if="!loadingSlots && slots.length === 0"
            class="rounded-xl border border-dashed border-amber-200 bg-amber-50 px-4 py-6 text-center text-sm text-amber-700"
          >
            No hay horarios disponibles para la fecha seleccionada.
          </div>
          <div v-else class="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
            <button
              v-for="slot in slots"
              :key="slot.startsAt"
              type="button"
              :class="[
                'px-3 py-2.5 rounded-xl border text-sm font-semibold transition-colors',
                selectedSlot?.startsAt === slot.startsAt
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50',
              ]"
              @click="selectSlot(slot)"
            >
              {{ formatAppointmentTime(slot.startsAt) }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Motivo de la consulta
          </label>
          <textarea
            v-model="form.reason"
            rows="2"
            maxlength="1000"
            placeholder="Opcional: describe brevemente el motivo de la cita"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div class="pt-2 flex justify-end space-x-3">
          <button
            type="button"
            class="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm"
            @click="close"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="!canSubmit"
            class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm"
          >
            {{ submitting ? 'Creando cita…' : 'Crear cita' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
