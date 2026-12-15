<script setup>
import BaseButton from '@/components/BaseButton.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import IconHistory from '~icons/mdi/history'
import IconStethoscope from '~icons/mdi/stethoscope'

defineProps({
  appointment: {
    type: Object,
    required: true
  },
  isPast: {
    type: Boolean,
    default: false
  }
})

defineEmits(['view-details', 'reschedule'])
</script>

<template>
  <div class="bg-neutral-900 p-6 rounded-2xl shadow-sm border border-[#6A5ACD]/20 hover:shadow-md transition-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div class="flex items-start space-x-4">
      <div class="w-12 h-12 rounded-2xl bg-[#6A5ACD]/15 text-[#B8A7FF] font-bold flex items-center justify-center text-xl flex-shrink-0">
        <component :is="isPast ? IconHistory : IconStethoscope" class="h-6 w-6" />
      </div>
      <div class="space-y-1">
        <div class="flex items-center space-x-2">
          <h4 class="font-bold text-white text-base">{{ appointment.specialty }}</h4>
          <AppStatusBadge :status="appointment.statusCode" size="sm" />
        </div>
        <p class="text-sm text-neutral-200 font-medium">{{ appointment.doctor }}</p>
        <p class="text-xs text-neutral-400">{{ appointment.date }} a las {{ appointment.time }} • {{ appointment.clinic }}</p>
      </div>
    </div>

    <div class="flex items-center space-x-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#6A5ACD]/20">
      <BaseButton buttonText="Ver detalles" size="sm" variant="outline" @click="$emit('view-details', appointment)" />
      <BaseButton v-if="!isPast" buttonText="Reprogramar" size="sm" variant="secondary" @click="$emit('reschedule', appointment)" />
    </div>
  </div>
</template>
