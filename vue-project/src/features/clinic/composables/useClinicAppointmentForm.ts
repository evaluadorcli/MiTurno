import { computed, ref } from 'vue'
import { ApiError } from '@/services/http'
import { useAuth } from '@/features/auth/composables/useAuth'
import type {
  Appointment,
  AvailabilitySlot,
  CreateAppointmentPayload,
} from '@/features/appointments/types'
import { patientFullName, type Patient } from '@/features/patients/types'
import { patientsService } from '@/features/patients/services/patients.service'
import { professionalsService } from '@/features/professionals/services/professionals.service'
import type { Professional } from '@/features/professionals/types'
import { clinicAppointmentsService } from '../services/clinic-appointments.service'

function errorMessage(exception: unknown, fallback: string): string {
  return exception instanceof ApiError ? exception.message : fallback
}

export function useClinicAppointmentForm() {
  const { user } = useAuth()
  const hospitalId = computed(() => user.value?.hospitalId ?? '')
  const requiresHospitalAssignment = computed(
    () => user.value?.role === 'SUPER_ADMIN' && !hospitalId.value,
  )
  const patients = ref<Patient[]>([])
  const professionals = ref<Professional[]>([])
  const slots = ref<AvailabilitySlot[]>([])
  const patientSearch = ref('')
  const loadingPatients = ref(false)
  const loadingProfessionals = ref(false)
  const loadingSlots = ref(false)
  const submitting = ref(false)
  const error = ref('')
  let availabilityRequest = 0

  const loadingOptions = computed(
    () => loadingPatients.value || loadingProfessionals.value,
  )

  const filteredPatients = computed(() => {
    const term = patientSearch.value.trim().toLowerCase()

    if (!term) {
      return patients.value
    }

    return patients.value.filter((patient) =>
      [
        patientFullName(patient),
        patient.nationalId ?? '',
        patient.phone ?? '',
        patient.email ?? '',
      ].some((value) => value.toLowerCase().includes(term)),
    )
  })

  async function loadOptions(force = false): Promise<void> {
    if (loadingOptions.value || (!force && patients.value.length > 0)) {
      return
    }

    loadingPatients.value = true
    loadingProfessionals.value = true
    error.value = ''

    try {
      const [patientsPage, professionalsPage] = await Promise.all([
        patientsService.list({ limit: 100 }),
        professionalsService.list({
          limit: 100,
          isActive: true,
          hospitalId: hospitalId.value || undefined,
        }),
      ])
      patients.value = patientsPage.items
      professionals.value = professionalsPage.items
    } catch (exception) {
      error.value = errorMessage(
        exception,
        'No se pudieron cargar los pacientes y profesionales',
      )
    } finally {
      loadingPatients.value = false
      loadingProfessionals.value = false
    }
  }

  async function loadAvailability(
    professionalId: string,
    date: string,
  ): Promise<void> {
    const requestId = ++availabilityRequest
    slots.value = []

    if (!professionalId || !date) {
      loadingSlots.value = false
      return
    }

    if (requiresHospitalAssignment.value) {
      loadingSlots.value = false
      error.value =
        'Tu usuario administrador general no tiene una clínica asignada. Usa una cuenta institucional de prueba para agendar citas.'
      return
    }

    loadingSlots.value = true
    error.value = ''

    try {
      const result = await clinicAppointmentsService.availability({
        professionalId,
        date,
        hospitalId: hospitalId.value || undefined,
      })
      if (requestId === availabilityRequest) {
        slots.value = result.slots
      }
    } catch (exception) {
      if (requestId === availabilityRequest) {
        error.value = errorMessage(
          exception,
          'No se pudo consultar la disponibilidad',
        )
      }
    } finally {
      if (requestId === availabilityRequest) {
        loadingSlots.value = false
      }
    }
  }

  async function createAppointment(
    payload: CreateAppointmentPayload,
  ): Promise<Appointment> {
    if (requiresHospitalAssignment.value) {
      error.value =
        'Tu usuario administrador general no tiene una clínica asignada. Usa una cuenta institucional de prueba para agendar citas.'
      throw new Error(error.value)
    }

    submitting.value = true
    error.value = ''

    try {
      return await clinicAppointmentsService.create({
        ...payload,
        hospitalId: hospitalId.value || payload.hospitalId,
      })
    } catch (exception) {
      error.value = errorMessage(exception, 'No se pudo crear la cita')
      throw exception
    } finally {
      submitting.value = false
    }
  }

  function resetAvailability(): void {
    availabilityRequest += 1
    slots.value = []
    loadingSlots.value = false
  }

  return {
    hospitalId,
    requiresHospitalAssignment,
    patients,
    professionals,
    slots,
    patientSearch,
    loadingPatients,
    loadingProfessionals,
    loadingSlots,
    loadingOptions,
    submitting,
    error,
    filteredPatients,
    loadOptions,
    loadAvailability,
    createAppointment,
    resetAvailability,
  }
}
