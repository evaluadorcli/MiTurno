<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
import AppDateTile from '@/components/ui/AppDateTile.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import type { AppointmentView } from '@/features/appointments/utils/appointment-format'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'

withDefaults(
  defineProps<{
    appointment: AppointmentView
    isPast?: boolean
  }>(),
  { isPast: false },
)

defineEmits<{
  'view-details': [appointment: AppointmentView]
  reschedule: [appointment: AppointmentView]
}>()
</script>

<template>
  <article
    class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4 transition-colors hover:border-[#6A5ACD]/40 sm:p-5"
  >
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-start gap-3.5">
        <AppDateTile :iso="appointment.startsAt" :muted="isPast" :show-year="isPast" />

        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="truncate text-base font-bold text-white">
              {{ appointment.specialty }}
            </h3>
            <AppStatusBadge :status="appointment.statusCode" size="sm" />
          </div>

          <p class="truncate text-sm font-medium text-neutral-200">
            {{ appointment.doctor }}
          </p>

          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400">
            <span class="inline-flex items-center gap-1">
              <IconClockOutline class="h-3.5 w-3.5 shrink-0 text-[#B8A7FF]" />
              {{ appointment.time }}
            </span>
            <span class="inline-flex min-w-0 items-center gap-1">
              <IconMapMarkerOutline class="h-3.5 w-3.5 shrink-0 text-[#B8A7FF]" />
              <span class="truncate">{{ appointment.clinic }}</span>
            </span>
          </div>
        </div>
      </div>

      <div class="flex shrink-0 flex-col gap-2 border-t border-[#6A5ACD]/15 pt-3 sm:flex-row sm:border-t-0 sm:pt-0">
        <BaseButton
          button-text="Ver detalle"
          size="sm"
          variant="outline"
          class="w-full sm:w-auto"
          @click="$emit('view-details', appointment)"
        />
        <BaseButton
          v-if="!isPast"
          button-text="Reprogramar"
          size="sm"
          variant="secondary"
          class="w-full sm:w-auto"
          @click="$emit('reschedule', appointment)"
        />
      </div>
    </div>

    <div v-if="$slots.footer" class="mt-3 border-t border-[#6A5ACD]/15 pt-3">
      <slot name="footer" />
    </div>
  </article>
</template>
