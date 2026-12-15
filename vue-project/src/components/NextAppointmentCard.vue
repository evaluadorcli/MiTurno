<script setup>
import { computed } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import { ACTIVE_STATUSES } from '@/features/appointments/types'
import IconCalendarMonthOutline from '~icons/mdi/calendar-month-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'

const props = defineProps({
  appointment: {
    type: Object,
    required: true
  }
})

defineEmits(['view-details', 'reschedule', 'cancel'])

const isActive = computed(() =>
  ACTIVE_STATUSES.includes(props.appointment.statusCode),
)
</script>

<template>
  <div class="bg-gradient-to-br from-[#6A5ACD] via-[#4b3f8f] to-[#2A2455] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
    <!-- Decorative elements -->
    <div class="absolute -right-16 -top-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center space-x-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur-md">
            <span class="h-2 w-2 animate-ping rounded-full bg-[#B8A7FF]"></span>
            <span>Próxima cita</span>
          </div>
          <AppStatusBadge :status="appointment.statusCode" size="sm" />
        </div>

        <div>
          <h3 class="text-2xl sm:text-3xl font-black tracking-tight">{{ appointment.specialty }}</h3>
          <p class="text-[#B8A7FF]/20 text-base mt-1">Con <span class="font-semibold text-white">{{ appointment.doctor }}</span></p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-sm text-[#B8A7FF]/20">
          <div class="flex items-center space-x-2">
            <IconCalendarMonthOutline class="h-4 w-4 shrink-0" />
            <span>{{ appointment.date }}</span>
          </div>
          <div class="flex items-center space-x-2">
            <IconClockOutline class="h-4 w-4 shrink-0" />
            <span>{{ appointment.time }}</span>
          </div>
          <div class="flex items-center space-x-2">
            <IconMapMarkerOutline class="h-4 w-4 shrink-0" />
            <span>{{ appointment.clinic }}</span>
          </div>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex flex-col items-stretch gap-3 border-t border-white/20 pt-4 sm:flex-row sm:items-center md:border-t-0 md:pt-0">
        <BaseButton buttonText="Ver detalles" variant="white" @click="$emit('view-details', appointment)" />
        <template v-if="isActive">
          <BaseButton buttonText="Reprogramar" variant="outline" class="border-[#E6E1FF]/50 text-white hover:bg-white/10" @click="$emit('reschedule', appointment)" />
          <button
            class="px-2 py-1 text-center text-xs font-medium text-[#B8A7FF]/30 underline hover:text-white sm:text-left"
            @click="$emit('cancel', appointment)"
          >
            Cancelar cita
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
