<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import { todayDateKey } from '@/features/clinic/composables/useClinicAppointments'
import IconChevronRight from '~icons/mdi/chevron-right'

const props = defineProps({
  appointments: {
    type: Array,
    required: true
  },
  canCreate: {
    type: Boolean,
    default: true
  }
})

defineEmits(['view-appointment', 'new-appointment'])

const selectedDate = ref(todayDateKey())

const dayAppointments = computed(() =>
  props.appointments
    .filter(appointment => appointment.dateKey === selectedDate.value)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
)
</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader
      eyebrow="Clínica"
      title="Agenda médica"
      description="Citas programadas para la fecha seleccionada."
    >
      <template #actions>
        <input
          v-model="selectedDate"
          type="date"
          aria-label="Fecha de la agenda"
          class="w-full rounded-xl border border-[#6A5ACD]/25 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD] sm:w-auto"
        />
        <button
          v-if="canCreate"
          type="button"
          class="inline-flex w-full items-center justify-center rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
          @click="$emit('new-appointment')"
        >
          Programar cita
        </button>
      </template>
    </AppPageHeader>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="flex items-center justify-between gap-3 border-b border-[#6A5ACD]/20 px-4 py-4 sm:px-6">
        <h3 class="font-bold text-white">
          Agenda del día
          <span class="text-sm font-medium text-neutral-400">({{ dayAppointments.length }})</span>
        </h3>
        <span class="text-xs font-medium text-neutral-500">{{ selectedDate }}</span>
      </div>

      <div v-if="dayAppointments.length === 0" class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12">
        No hay citas registradas para esta fecha.
      </div>

      <ul v-else class="divide-y divide-[#6A5ACD]/15">
        <li
          v-for="app in dayAppointments"
          :key="app.id"
          class="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <div class="flex min-w-0 items-start gap-3">
            <div class="flex w-16 shrink-0 flex-col items-center rounded-xl border border-[#6A5ACD]/25 bg-[#6A5ACD]/10 px-2 py-2 text-center">
              <span class="text-[10px] font-bold uppercase tracking-wide text-[#B8A7FF]">Hora</span>
              <span class="mt-0.5 text-xs font-bold leading-tight text-white">{{ app.time }}</span>
            </div>

            <div class="min-w-0">
              <p class="truncate text-sm font-bold text-white">{{ app.patientName }}</p>
              <p class="mt-0.5 truncate text-xs text-neutral-400">
                {{ app.doctor }} · {{ app.specialty }}
              </p>
            </div>
          </div>

          <div class="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
            <AppStatusBadge :status="app.statusCode" />
            <BaseButton
              size="sm"
              variant="secondary"
              class="w-full sm:w-auto"
              @click="$emit('view-appointment', app)"
            >
              Ver detalle
              <IconChevronRight class="h-4 w-4" />
            </BaseButton>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
