<script setup lang="ts">
import { onMounted, ref } from 'vue'
import RegisterPatientModal from '@/components/RegisterPatientModal.vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import { patientsService } from '@/features/patients/services/patients.service'
import { patientFullName, type Patient } from '@/features/patients/types'
import IconAccountEdit from '~icons/mdi/account-edit'
import IconAccountOutline from '~icons/mdi/account-outline'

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
    <AppPageHeader eyebrow="Portal del paciente" title="Mi perfil" />

    <div
      v-if="error"
      class="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl bg-[#6A5ACD]/15 border border-[#6A5ACD]/30 px-4 py-3 text-sm text-[#B8A7FF]"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400">
      Cargando tu perfil…
    </div>

    <AppEmptyState
      v-else-if="patients.length === 0"
      title="Sin perfil vinculado"
      description="No hay un perfil de paciente asociado a tu cuenta."
      :icon="IconAccountOutline"
    />

    <div
      v-for="patient in patients"
      :key="patient.id"
      class="bg-neutral-900 p-5 sm:p-8 rounded-3xl shadow-sm border border-[#6A5ACD]/20 space-y-5 sm:space-y-6"
    >
      <div
        class="flex flex-col gap-4 pb-6 border-b border-[#6A5ACD]/20 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-center space-x-4">
          <div class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD] text-xl font-bold text-white shadow-md sm:h-20 sm:w-20 sm:text-2xl">
            {{ initials(patient) }}
          </div>
          <div>
            <h3 class="text-base font-bold text-white sm:text-lg">{{ patientFullName(patient) }}</h3>
            <p class="text-xs text-neutral-400">
              Identificación: {{ patient.nationalId || 'No registrada' }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-4 py-2 text-sm font-semibold text-[#B8A7FF] transition-colors hover:bg-[#6A5ACD]/20 sm:w-auto"
          @click="openEdit(patient)"
        >
          <IconAccountEdit class="h-4 w-4" />
          Editar mis datos
        </button>
      </div>

      <dl class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 sm:gap-6">
        <div>
          <dt class="text-xs font-semibold text-neutral-400 uppercase mb-1">Fecha de nacimiento</dt>
          <dd class="text-white font-medium">{{ formatBirthDate(patient.birthDate) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-neutral-400 uppercase mb-1">Sexo</dt>
          <dd class="text-white font-medium">{{ patient.sex || 'No registrado' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-neutral-400 uppercase mb-1">Teléfono</dt>
          <dd class="text-white font-medium">{{ patient.phone || 'No registrado' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold text-neutral-400 uppercase mb-1">Correo electrónico</dt>
          <dd class="text-white font-medium">{{ patient.email || 'No registrado' }}</dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-semibold text-neutral-400 uppercase mb-1">Dirección</dt>
          <dd class="text-white font-medium">{{ patient.address || 'No registrada' }}</dd>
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
