<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import AppDateTile from '@/components/ui/AppDateTile.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconChevronRight from '~icons/mdi/chevron-right'
import type { AppointmentStatus } from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'

const props = withDefaults(
  defineProps<{
    appointments: ClinicAppointmentRow[]
    loading?: boolean
    canCreate?: boolean
  }>(),
  { loading: false, canCreate: true },
)

defineEmits<{
  'view-appointment': [appointment: ClinicAppointmentRow]
  'new-appointment': []
}>()

const search = ref('')
const statusFilter = ref<AppointmentStatus | ''>('')
const dateFilter = ref('')

const filteredAppointments = computed(() => {
  const term = search.value.trim().toLowerCase()

  return props.appointments.filter((appointment) => {
    if (statusFilter.value && appointment.statusCode !== statusFilter.value) {
      return false
    }
    if (dateFilter.value && appointment.dateKey !== dateFilter.value) {
      return false
    }
    if (!term) {
      return true
    }

    return [
      appointment.code,
      appointment.patientName,
      appointment.doctor,
      appointment.specialty,
      appointment.createdByName,
    ].some((value) => value.toLowerCase().includes(term))
  })
})

const hasFilters = computed(
  () => Boolean(search.value.trim() || statusFilter.value || dateFilter.value),
)

function clearFilters(): void {
  search.value = ''
  statusFilter.value = ''
  dateFilter.value = ''
}

</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader
      eyebrow="Clínica"
      title="Gestión de citas"
      description="Consulta, filtra y actualiza las citas de la institución."
    >
      <template #actions>
        <button
          v-if="canCreate"
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
          @click="$emit('new-appointment')"
        >
          Nueva cita
        </button>
      </template>
    </AppPageHeader>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 p-4 sm:p-5">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Buscar paciente, médico o registro"
          class="px-4 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        />
        <select
          v-model="statusFilter"
          class="px-3 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        >
          <option value="">Todos los estados</option>
          <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
        <input
          v-model="dateFilter"
          type="date"
          class="px-3 py-2.5 bg-neutral-950 border border-[#6A5ACD]/25 rounded-xl text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD]"
        />
        <button
          type="button"
          :disabled="!hasFilters"
          class="px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 text-sm font-semibold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40"
          @click="clearFilters"
        >
          Limpiar filtros
        </button>
      </div>
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="flex items-center justify-between border-b border-[#6A5ACD]/20 px-4 py-4 sm:px-6">
        <h3 class="font-bold text-white">
          Citas de la institución
          <span class="text-sm font-medium text-neutral-400">({{ filteredAppointments.length }})</span>
        </h3>
        <span v-if="loading" class="text-xs font-semibold text-[#B8A7FF]" role="status">
          Actualizando…
        </span>
      </div>

      <div v-if="!filteredAppointments.length" class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12">
        {{ hasFilters ? 'No hay citas que coincidan con los filtros.' : 'No hay citas registradas.' }}
      </div>

      <div v-else>
        <ul class="divide-y divide-[#6A5ACD]/15 lg:hidden">
          <li v-for="app in filteredAppointments" :key="app.id" class="space-y-3 px-4 py-4">
            <div class="flex items-start gap-3">
              <AppDateTile :iso="app.startsAt" show-year />

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p class="truncate font-bold text-white">{{ app.patientName }}</p>
                  <AppStatusBadge :status="app.statusCode" size="sm" />
                </div>

                <p class="mt-0.5 text-xs text-neutral-500">
                  #{{ app.code }} · {{ app.time }}
                </p>

                <p class="mt-1.5 truncate text-sm font-medium text-neutral-200">
                  {{ app.doctor }}
                </p>
                <p class="truncate text-xs text-neutral-400">{{ app.specialty }}</p>
              </div>
            </div>

            <BaseButton
              block
              size="sm"
              variant="secondary"
              @click="$emit('view-appointment', app)"
            >
              Gestionar cita
              <IconChevronRight class="h-4 w-4" />
            </BaseButton>
          </li>
        </ul>

        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#6A5ACD]/20 bg-neutral-950 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                <th class="px-4 py-2.5">Paciente</th>
                <th class="px-4 py-2.5">Especialista</th>
                <th class="px-4 py-2.5">Fecha y hora</th>
                <th class="px-4 py-2.5">Estado</th>
                <th class="px-4 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10 text-sm">
              <tr
                v-for="app in filteredAppointments"
                :key="app.id"
                class="transition-colors hover:bg-neutral-800/70"
              >
                <td class="px-4 py-3">
                  <p class="font-semibold text-white">{{ app.patientName }}</p>
                  <p class="text-[11px] text-neutral-500">#{{ app.code }}</p>
                </td>
                <td class="px-4 py-3">
                  <p class="font-medium text-white">{{ app.doctor }}</p>
                  <p class="text-xs text-neutral-400">{{ app.specialty }}</p>
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-neutral-300">
                  {{ app.date }} · {{ app.time }}
                </td>
                <td class="px-4 py-3">
                  <AppStatusBadge :status="app.statusCode" />
                </td>
                <td class="px-4 py-3 text-right">
                  <button
                    type="button"
                    class="rounded-lg bg-[#6A5ACD]/15 px-2.5 py-1.5 text-xs font-semibold text-[#B8A7FF] transition-colors hover:text-[#E6E1FF]"
                    @click="$emit('view-appointment', app)"
                  >
                    Gestionar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
