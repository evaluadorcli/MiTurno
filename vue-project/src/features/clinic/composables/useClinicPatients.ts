import { ref } from 'vue'
import { ApiError } from '@/services/http'
import { patientsService } from '@/features/patients/services/patients.service'
import type { Patient, UpdatePatientPayload } from '@/features/patients/types'

function errorMessage(exception: unknown): string {
  return exception instanceof ApiError
    ? exception.message
    : 'No se pudieron cargar los pacientes'
}

export function useClinicPatients() {
  const patients = ref<Patient[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')

  async function fetchPatients(): Promise<void> {
    loading.value = true
    error.value = ''

    try {
      const page = await patientsService.list({ limit: 100 })
      patients.value = page.items
      loaded.value = true
    } catch (exception) {
      error.value = errorMessage(exception)
    } finally {
      loading.value = false
    }
  }

  async function ensureLoaded(): Promise<void> {
    if (!loaded.value && !loading.value) {
      await fetchPatients()
    }
  }

  function replacePatient(patient: Patient): void {
    const index = patients.value.findIndex((item) => item.id === patient.id)
    if (index >= 0) {
      patients.value[index] = patient
    } else {
      patients.value = [patient, ...patients.value]
    }
  }

  function addPatient(patient: Patient): void {
    replacePatient(patient)
  }

  async function updatePatient(
    id: string,
    payload: UpdatePatientPayload,
  ): Promise<Patient> {
    const patient = await patientsService.update(id, payload)
    replacePatient(patient)
    return patient
  }

  async function deactivatePatient(id: string): Promise<Patient> {
    const patient = await patientsService.deactivate(id)
    patients.value = patients.value.filter((item) => item.id !== patient.id)
    return patient
  }

  async function removePatient(id: string): Promise<Patient> {
    const patient = await patientsService.remove(id)
    patients.value = patients.value.filter((item) => item.id !== patient.id)
    return patient
  }

  return {
    patients,
    loading,
    loaded,
    error,
    fetchPatients,
    ensureLoaded,
    addPatient,
    updatePatient,
    deactivatePatient,
    removePatient,
  }
}
