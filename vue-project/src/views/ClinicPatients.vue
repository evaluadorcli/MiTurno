<script setup lang="ts">
import { computed, ref } from 'vue'
import { patientFullName, type Patient } from '@/features/patients/types'

const props = withDefaults(
  defineProps<{
    patients: Patient[]
    loading?: boolean
    error?: string
    canRegister?: boolean
    canManage?: boolean
  }>(),
  { loading: false, error: '', canRegister: true, canManage: true },
)

defineEmits<{
  'register-patient': []
  'edit-patient': [patient: Patient]
  'deactivate-patient': [patient: Patient]
}>()

const search = ref('')

const filteredPatients = computed(() => {
  const term = search.value.trim().toLowerCase()

  if (!term) {
    return props.patients
  }

  return props.patients.filter((patient) =>
    [
      patientFullName(patient),
      patient.nationalId ?? '',
      patient.phone ?? '',
      patient.email ?? '',
    ].some((value) => value.toLowerCase().includes(term)),
  )
})

const birthDateFormatter = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const createdAtFormatter = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function formatBirthDate(value: string): string {
  return birthDateFormatter.format(new Date(value))
}

function formatCreatedAt(value: string): string {
  return createdAtFormatter.format(new Date(value))
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Directorio de Pacientes</h2>
        <p class="text-sm text-gray-500">
          Consulta y registra pacientes para programar sus citas.
        </p>
      </div>
      <button
        v-if="canRegister"
        class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
        @click="$emit('register-patient')"
      >
        + Registrar Paciente
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div class="bg-white rounded-3xl shadow-xs border border-gray-100 p-4 sm:p-5">
      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Buscar por nombre, documento, teléfono o correo"
          class="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span class="text-xs font-semibold text-gray-500">
          {{ filteredPatients.length }} de {{ patients.length }} pacientes
        </span>
      </div>
    </div>

    <div class="bg-white rounded-3xl shadow-xs border border-gray-100 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 class="font-bold text-gray-900">Pacientes registrados</h3>
        <span v-if="loading" class="text-xs font-semibold text-blue-600" role="status">
          Cargando…
        </span>
      </div>

      <div
        v-if="!loading && filteredPatients.length === 0"
        class="px-6 py-12 text-center text-sm text-gray-500"
      >
        {{
          search.trim()
            ? 'No hay pacientes que coincidan con la búsqueda.'
            : 'Aún no hay pacientes registrados.'
        }}
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100"
            >
              <th class="py-3.5 px-6">Paciente</th>
              <th class="py-3.5 px-6">Documento / ID</th>
              <th class="py-3.5 px-6">Teléfono</th>
              <th class="py-3.5 px-6">Nacimiento</th>
              <th class="py-3.5 px-6">Correo</th>
              <th class="py-3.5 px-6">Registro</th>
              <th v-if="canManage" class="py-3.5 px-6 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-sm">
            <tr
              v-for="patient in filteredPatients"
              :key="patient.id"
              class="hover:bg-gray-50 transition-colors"
            >
              <td class="py-4 px-6 font-bold text-gray-900">
                {{ patientFullName(patient) }}
              </td>
              <td class="py-4 px-6 text-gray-600">{{ patient.nationalId ?? '—' }}</td>
              <td class="py-4 px-6 text-gray-600">{{ patient.phone ?? '—' }}</td>
              <td class="py-4 px-6 text-gray-600">{{ formatBirthDate(patient.birthDate) }}</td>
              <td class="py-4 px-6 text-gray-600">{{ patient.email ?? '—' }}</td>
              <td class="py-4 px-6 text-gray-500">{{ formatCreatedAt(patient.createdAt) }}</td>
              <td v-if="canManage" class="py-4 px-6 text-right whitespace-nowrap">
                <button
                  type="button"
                  class="text-xs font-semibold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-lg hover:bg-blue-50"
                  @click="$emit('edit-patient', patient)"
                >
                  Editar
                </button>
                <button
                  type="button"
                  class="text-xs font-semibold text-red-600 hover:text-red-800 px-2 py-1 rounded-lg hover:bg-red-50"
                  @click="$emit('deactivate-patient', patient)"
                >
                  Desactivar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
