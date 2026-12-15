<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import { ACTIVE_STATUSES } from '@/features/appointments/types'
import type { AppointmentView } from '@/features/appointments/utils/appointment-format'
import IconCalendarMonthOutline from '~icons/mdi/calendar-month-outline'
import IconCalendarRemoveOutline from '~icons/mdi/calendar-remove-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'

const props = defineProps<{
  appointment: AppointmentView
}>()

defineEmits<{
  'view-details': [appointment: AppointmentView]
  reschedule: [appointment: AppointmentView]
  cancel: [appointment: AppointmentView]
}>()

const isActive = computed(() =>
  ACTIVE_STATUSES.includes(props.appointment.statusCode),
)
</script>

<template>
  <article class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6A5ACD] via-[#4b3f8f] to-[#2A2455] p-5 text-white shadow-xl sm:p-6">
    <div class="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

    <div class="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="min-w-0 space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide backdrop-blur-md">
            <span class="h-1.5 w-1.5 rounded-full bg-[#B8A7FF]" />
            Próxima cita
          </span>
          <AppStatusBadge :status="appointment.statusCode" size="sm" />
        </div>

        <div class="space-y-1">
          <h3 class="text-2xl font-black tracking-tight sm:text-3xl">
            {{ appointment.specialty }}
          </h3>
          <p class="text-sm text-white/70">
            Atendido por
            <span class="font-semibold text-white">{{ appointment.doctor }}</span>
          </p>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div class="rounded-xl bg-white/10 px-3 py-2">
            <p class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
              <IconCalendarMonthOutline class="h-3.5 w-3.5" />
              Fecha
            </p>
            <p class="mt-0.5 text-sm font-semibold">{{ appointment.date }}</p>
          </div>
          <div class="rounded-xl bg-white/10 px-3 py-2">
            <p class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
              <IconClockOutline class="h-3.5 w-3.5" />
              Hora
            </p>
            <p class="mt-0.5 text-sm font-semibold">{{ appointment.time }}</p>
          </div>
          <div class="col-span-2 rounded-xl bg-white/10 px-3 py-2 sm:col-span-1">
            <p class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
              <IconMapMarkerOutline class="h-3.5 w-3.5" />
              Clínica
            </p>
            <p class="mt-0.5 truncate text-sm font-semibold">{{ appointment.clinic }}</p>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-2 border-t border-white/20 pt-4 sm:flex-row sm:items-center lg:border-t-0 lg:pt-0">
        <BaseButton
          button-text="Ver detalle"
          variant="white"
          class="w-full sm:w-auto"
          @click="$emit('view-details', appointment)"
        />
        <template v-if="isActive">
          <BaseButton
            button-text="Reprogramar"
            variant="outline"
            class="w-full border-white/40 text-white hover:bg-white/10 sm:w-auto"
            @click="$emit('reschedule', appointment)"
          />
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            @click="$emit('cancel', appointment)"
          >
            <IconCalendarRemoveOutline class="h-4 w-4" />
            Cancelar cita
          </button>
        </template>
      </div>
    </div>
  </article>
</template>
