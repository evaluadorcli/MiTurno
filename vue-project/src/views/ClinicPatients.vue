<script setup lang="ts">
import { computed, ref } from 'vue'
import { patientFullName, type Patient } from '@/features/patients/types'

const props = withDefaults(
  defineProps<{
    patients: Patient[]
    loading?: boolean
    error?: string
    canRegister?: boolean
  }>(),
  { loading: false, error: '', canRegister: true },
)

defineEmits<{
  'register-patient': []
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
        <h2 class="text-xl font-bold text-white sm:text-2xl">Pacientes de la clínica</h2>
      </div>
      <button
        v-if="canRegister"
        class="w-full rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7c6dd8] sm:w-auto"
        @click="$emit('register-patient')"
      >
        + Registrar Paciente
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 p-4 sm:p-5">
      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Buscar paciente"
          class="w-full rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        />
        <span class="text-xs font-semibold text-neutral-400">
          {{ filteredPatients.length }} de {{ patients.length }} pacientes
        </span>
      </div>
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="flex items-center justify-between border-b border-[#6A5ACD]/20 px-4 py-4 sm:px-6">
        <h3 class="font-bold text-white">Pacientes atendidos</h3>
        <span v-if="loading" class="text-xs font-semibold text-[#B8A7FF]" role="status">
          Cargando…
        </span>
      </div>

      <div
        v-if="!loading && filteredPatients.length === 0"
        class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12"
      >
        {{
          search.trim()
            ? 'No hay pacientes que coincidan con la búsqueda.'
            : 'Aún no hay pacientes con citas en tu institución.'
        }}
      </div>

      <div v-else>
        <ul class="divide-y divide-white/10 lg:hidden">
          <li
            v-for="patient in filteredPatients"
            :key="patient.id"
            class="px-4 py-4"
          >
            <div class="flex items-start justify-between gap-3">
              <p class="font-bold text-white">{{ patientFullName(patient) }}</p>
              <span class="shrink-0 text-xs text-neutral-500">
                {{ formatCreatedAt(patient.createdAt) }}
              </span>
            </div>
            <dl class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <div>
                <dt class="text-neutral-500">Documento</dt>
                <dd class="text-neutral-300">{{ patient.nationalId ?? '—' }}</dd>
              </div>
              <div>
                <dt class="text-neutral-500">Teléfono</dt>
                <dd class="text-neutral-300">{{ patient.phone ?? '—' }}</dd>
              </div>
              <div>
                <dt class="text-neutral-500">Nacimiento</dt>
                <dd class="text-neutral-300">{{ formatBirthDate(patient.birthDate) }}</dd>
              </div>
              <div class="col-span-2">
                <dt class="text-neutral-500">Correo</dt>
                <dd class="break-all text-neutral-300">{{ patient.email ?? '—' }}</dd>
              </div>
            </dl>
          </li>
        </ul>

        <div class="hidden overflow-x-auto lg:block">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-neutral-950 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-[#6A5ACD]/20"
            >
              <th class="py-3.5 px-6">Paciente</th>
              <th class="py-3.5 px-6">Documento / ID</th>
              <th class="py-3.5 px-6">Teléfono</th>
              <th class="py-3.5 px-6">Nacimiento</th>
              <th class="py-3.5 px-6">Correo</th>
              <th class="py-3.5 px-6">Registro</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10 text-sm">
            <tr
              v-for="patient in filteredPatients"
              :key="patient.id"
              class="hover:bg-neutral-800 transition-colors"
            >
              <td class="py-4 px-6 font-bold text-white">
                {{ patientFullName(patient) }}
              </td>
              <td class="py-4 px-6 text-neutral-300">{{ patient.nationalId ?? '—' }}</td>
              <td class="py-4 px-6 text-neutral-300">{{ patient.phone ?? '—' }}</td>
              <td class="py-4 px-6 text-neutral-300">{{ formatBirthDate(patient.birthDate) }}</td>
              <td class="py-4 px-6 text-neutral-300">{{ patient.email ?? '—' }}</td>
              <td class="py-4 px-6 text-neutral-400">{{ formatCreatedAt(patient.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    </div>
  </div>
</template>
