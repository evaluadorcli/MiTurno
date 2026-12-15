<script setup lang="ts">
import { computed, ref } from 'vue'
import { patientFullName, type Patient } from '@/features/patients/types'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconCakeVariantOutline from '~icons/mdi/cake-variant-outline'
import IconCardAccountDetailsOutline from '~icons/mdi/card-account-details-outline'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconPhoneOutline from '~icons/mdi/phone-outline'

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

function initials(patient: Patient): string {
  return `${patient.firstName.charAt(0)}${patient.lastName.charAt(0)}`.toUpperCase()
}

function formatBirthDate(value: string): string {
  return birthDateFormatter.format(new Date(value))
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader
      eyebrow="Clínica"
      title="Pacientes"
      description="Directorio de pacientes con citas en la institución."
    >
      <template #actions>
        <button
          v-if="canRegister"
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
          @click="$emit('register-patient')"
        >
          Registrar paciente
        </button>
      </template>
    </AppPageHeader>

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
        <span class="shrink-0 rounded-full bg-[#6A5ACD]/10 px-3 py-1 text-xs font-semibold text-[#B8A7FF]">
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
        <ul class="divide-y divide-[#6A5ACD]/15 lg:hidden">
          <li
            v-for="patient in filteredPatients"
            :key="patient.id"
            class="space-y-3 px-4 py-4"
          >
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD]/20 text-sm font-bold text-[#B8A7FF]">
                {{ initials(patient) }}
              </div>
              <div class="min-w-0">
                <p class="truncate font-bold text-white">{{ patientFullName(patient) }}</p>
                <p class="text-xs text-neutral-500">{{ patient.nationalId ?? 'Sin documento' }}</p>
              </div>
            </div>

            <dl class="space-y-2 rounded-xl bg-neutral-950/60 p-3 text-xs">
              <div class="flex items-center gap-2">
                <IconCardAccountDetailsOutline class="h-4 w-4 shrink-0 text-neutral-500" />
                <dt class="text-neutral-500">Documento</dt>
                <dd class="ml-auto min-w-0 truncate font-medium text-neutral-200">
                  {{ patient.nationalId ?? '—' }}
                </dd>
              </div>
              <div class="flex items-center gap-2">
                <IconPhoneOutline class="h-4 w-4 shrink-0 text-neutral-500" />
                <dt class="text-neutral-500">Teléfono</dt>
                <dd class="ml-auto min-w-0 truncate font-medium text-neutral-200">
                  <a
                    v-if="patient.phone"
                    :href="`tel:${patient.phone}`"
                    class="hover:text-[#B8A7FF]"
                  >
                    {{ patient.phone }}
                  </a>
                  <span v-else>—</span>
                </dd>
              </div>
              <div class="flex items-center gap-2">
                <IconCakeVariantOutline class="h-4 w-4 shrink-0 text-neutral-500" />
                <dt class="text-neutral-500">Nacimiento</dt>
                <dd class="ml-auto min-w-0 truncate font-medium text-neutral-200">
                  {{ formatBirthDate(patient.birthDate) }}
                </dd>
              </div>
              <div class="flex items-center gap-2">
                <IconEmailOutline class="h-4 w-4 shrink-0 text-neutral-500" />
                <dt class="text-neutral-500">Correo</dt>
                <dd class="ml-auto min-w-0 truncate font-medium text-neutral-200">
                  <a
                    v-if="patient.email"
                    :href="`mailto:${patient.email}`"
                    class="hover:text-[#B8A7FF]"
                  >
                    {{ patient.email }}
                  </a>
                  <span v-else>—</span>
                </dd>
              </div>
            </dl>
          </li>
        </ul>

        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#6A5ACD]/20 bg-neutral-950 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                <th class="px-4 py-2.5">Paciente</th>
                <th class="px-4 py-2.5">Documento</th>
                <th class="px-4 py-2.5">Teléfono</th>
                <th class="px-4 py-2.5">Correo</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10 text-sm">
              <tr
                v-for="patient in filteredPatients"
                :key="patient.id"
                class="transition-colors hover:bg-neutral-800/70"
              >
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2.5">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD]/20 text-[11px] font-bold text-[#B8A7FF]">
                      {{ initials(patient) }}
                    </span>
                    <span class="font-semibold text-white">{{ patientFullName(patient) }}</span>
                  </div>
                </td>
                <td class="px-4 py-3 text-neutral-300">{{ patient.nationalId ?? '—' }}</td>
                <td class="px-4 py-3 text-neutral-300">{{ patient.phone ?? '—' }}</td>
                <td class="px-4 py-3 text-neutral-300">{{ patient.email ?? '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
