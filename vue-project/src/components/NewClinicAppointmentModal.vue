<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { Appointment, AvailabilitySlot } from '@/features/appointments/types'
import { formatAppointmentTime } from '@/features/appointments/utils/appointment-format'
import { todayDateKey } from '@/features/clinic/composables/useClinicAppointments'
import { useClinicAppointmentForm } from '@/features/clinic/composables/useClinicAppointmentForm'
import { patientFullName, type Patient } from '@/features/patients/types'
import { professionalFullName } from '@/features/professionals/types'
import IconAccountSearch from '~icons/mdi/account-search'
import IconCalendarPlus from '~icons/mdi/calendar-plus'
import IconClockOutline from '~icons/mdi/clock-outline'

const props = defineProps<{
  open: boolean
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
  () => props.open,
  (open) => {
    if (open) {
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
    if (!props.open) {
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
  <AppModal
    :open="open"
    title="Programar nueva cita"
    description="Selecciona al paciente, el profesional y un horario disponible."
    size="lg"
    :close-on-backdrop="!submitting"
    :close-on-esc="!submitting"
    @close="close"
  >
    <div class="space-y-5">
      <AppAlert v-if="requiresHospitalAssignment" tone="warning">
        Tu usuario administrador general no tiene una clínica asignada. La creación de
        citas requiere una institución. Usa una cuenta institucional de prueba para
        agendar.
      </AppAlert>

      <AppAlert v-if="error || localError" tone="danger">
        {{ error || localError }}
      </AppAlert>

      <section class="space-y-3">
        <div>
          <label for="clinic-patient-search" class="app-label">Paciente</label>
          <div class="relative">
            <IconAccountSearch
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
            />
            <input
              id="clinic-patient-search"
              v-model="patientSearch"
              type="search"
              placeholder="Buscar por nombre, documento, teléfono o correo"
              class="app-input pl-9"
            />
          </div>
        </div>

        <select
          v-model="form.patientId"
          required
          :disabled="loadingOptions"
          class="app-input"
        >
          <option value="">
            {{ loadingOptions ? 'Cargando pacientes…' : 'Selecciona un paciente' }}
          </option>
          <option v-for="patient in filteredPatients" :key="patient.id" :value="patient.id">
            {{ patientOptionLabel(patient) }}
          </option>
        </select>
        <p v-if="!loadingOptions && patients.length === 0" class="text-xs text-amber-300">
          No hay pacientes registrados. Registra uno desde el directorio de pacientes.
        </p>
        <p
          v-else-if="!loadingOptions && filteredPatients.length === 0"
          class="text-xs text-neutral-400"
        >
          No hay pacientes que coincidan con la búsqueda.
        </p>
      </section>

      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label for="clinic-professional" class="app-label">Profesional</label>
          <select
            id="clinic-professional"
            v-model="form.professionalId"
            required
            :disabled="loadingOptions"
            class="app-input"
          >
            <option value="">
              {{ loadingOptions ? 'Cargando profesionales…' : 'Selecciona un profesional' }}
            </option>
            <option
              v-for="professional in professionals"
              :key="professional.id"
              :value="professional.id"
            >
              Dr(a). {{ professionalFullName(professional) }} —
              {{ professional.specialty.name }}
            </option>
          </select>
        </div>
        <div>
          <label for="clinic-date" class="app-label">Fecha</label>
          <input
            id="clinic-date"
            v-model="form.date"
            type="date"
            required
            :min="minDate"
            class="app-input"
          />
        </div>
      </section>

      <section>
        <div class="mb-2 flex items-center justify-between gap-3">
          <h4 class="flex items-center gap-1.5 text-sm font-bold text-white">
            <IconClockOutline class="h-4 w-4 text-neutral-400" />
            Horarios disponibles
          </h4>
          <span v-if="loadingSlots" class="text-xs text-neutral-400" role="status">
            Consultando…
          </span>
        </div>

        <p
          v-if="!form.professionalId || !form.date"
          class="rounded-xl border border-dashed border-[#6A5ACD]/20 bg-neutral-950 px-4 py-6 text-center text-sm text-neutral-400"
        >
          Selecciona un profesional y una fecha para consultar la disponibilidad.
        </p>
        <p
          v-else-if="!loadingSlots && slots.length === 0"
          class="rounded-xl border border-dashed border-amber-500/30 bg-amber-500/10 px-4 py-6 text-center text-sm text-amber-300"
        >
          No hay horarios disponibles para la fecha seleccionada.
        </p>
        <div v-else class="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
          <button
            v-for="slot in slots"
            :key="slot.startsAt"
            type="button"
            class="rounded-xl border px-3 py-2.5 text-sm font-semibold transition"
            :class="
              selectedSlot?.startsAt === slot.startsAt
                ? 'border-[#6A5ACD] bg-[#6A5ACD] text-white shadow-sm'
                : 'border-[#6A5ACD]/20 bg-neutral-900 text-neutral-200 hover:border-[#B8A7FF] hover:bg-[#6A5ACD]/15'
            "
            @click="selectSlot(slot)"
          >
            {{ formatAppointmentTime(slot.startsAt) }}
          </button>
        </div>
      </section>

      <div>
        <label for="clinic-reason" class="app-label">Motivo de la consulta</label>
        <textarea
          id="clinic-reason"
          v-model="form.reason"
          rows="2"
          maxlength="1000"
          class="app-input resize-none"
          placeholder="Opcional: describe brevemente el motivo de la cita"
        />
      </div>
    </div>

    <template #footer>
      <button type="button" class="app-btn-secondary" :disabled="submitting" @click="close">
        Cancelar
      </button>
      <button
        type="button"
        class="app-btn-primary"
        :disabled="!canSubmit"
        @click="submit"
      >
        <IconCalendarPlus class="h-4 w-4" />
        {{ submitting ? 'Creando cita…' : 'Crear cita' }}
      </button>
    </template>
  </AppModal>
</template>
