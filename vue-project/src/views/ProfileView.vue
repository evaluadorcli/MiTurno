<script setup lang="ts">
import { onMounted, ref } from 'vue'
import RegisterPatientModal from '@/components/RegisterPatientModal.vue'
import { patientsService } from '@/features/patients/services/patients.service'
import { patientFullName, type Patient } from '@/features/patients/types'
import IconAccountEdit from '~icons/mdi/account-edit'

const patients = ref<Patient[]>([])
const loading = ref(false)
const error = ref('')
const notice = ref('')
const selectedPatient = ref<Patient | null>(null)
const isEditOpen = ref(false)

const birthDateFormatter = new Intl.DateTimeFormat('es-NI', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

function formatBirthDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) {
    return value
  }
  return birthDateFormatter.format(new Date(year, month - 1, day))
}

function initials(patient: Patient): string {
  return `${patient.firstName.charAt(0)}${patient.lastName.charAt(0)}`.toUpperCase()
}

function openEdit(patient: Patient): void {
  selectedPatient.value = patient
  isEditOpen.value = true
}

function handleSaved(patient: Patient): void {
  patients.value = patients.value.map((item) =>
    item.id === patient.id ? patient : item,
  )
  isEditOpen.value = false
  selectedPatient.value = null
  notice.value = 'Tu información se actualizó correctamente.'
  window.setTimeout(() => {
    notice.value = ''
  }, 4000)
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    patients.value = await patientsService.getMine()
  } catch (exception) {
    error.value =
      exception instanceof Error ? exception.message : 'No se pudo cargar tu perfil'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="space-y-6 pb-12 max-w-3xl">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">Perfil del Paciente</h2>
      <p class="text-sm text-gray-500">Consulta y actualiza tu información personal y datos de contacto.</p>
    </div>

    <div
      v-if="error"
      class="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500">
      Cargando tu perfil…
    </div>

    <div v-else-if="patients.length === 0" class="bg-white p-8 rounded-3xl border border-gray-100 text-center">
      <p class="text-gray-500">No hay un perfil de paciente vinculado a tu cuenta.</p>
    </div>

    <div
      v-for="patient in patients"
      :key="patient.id"
      class="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6"
    >
      <div
        class="flex flex-col gap-4 pb-6 border-b border-gray-100 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-center space-x-6">
          <div class="w-20 h-20 rounded-full bg-emerald-600 text-white font-bold text-2xl flex items-center justify-center shadow-md">
            {{ initials(patient) }}
          </div>
          <div>
            <h3 class="font-bold text-lg text-gray-900">{{ patientFullName(patient) }}</h3>
            <p class="text-xs text-gray-500">
              Identificación: {{ patient.nationalId || 'No registrada' }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
          @click="openEdit(patient)"
        >
          <IconAccountEdit class="h-4 w-4" />
          Editar mis datos
        </button>
      </div>

      <dl class="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
        <div>
          <dt class="text-xs font-semibold text-gray-500 uppercase mb-1">Fecha de nacimiento</dt>
          <dd class="text-gray-900 font-medium">{{ formatBirthDate(patient.birthDate) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-gray-500 uppercase mb-1">Sexo</dt>
          <dd class="text-gray-900 font-medium">{{ patient.sex || 'No registrado' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-gray-500 uppercase mb-1">Teléfono</dt>
          <dd class="text-gray-900 font-medium">{{ patient.phone || 'No registrado' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-gray-500 uppercase mb-1">Correo electrónico</dt>
          <dd class="text-gray-900 font-medium">{{ patient.email || 'No registrado' }}</dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-semibold text-gray-500 uppercase mb-1">Dirección</dt>
          <dd class="text-gray-900 font-medium">{{ patient.address || 'No registrada' }}</dd>
        </div>
      </dl>
    </div>

    <RegisterPatientModal
      :open="isEditOpen"
      :patient="selectedPatient"
      self-service
      @close="isEditOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
