<script setup lang="ts">
import { computed } from 'vue'
import type { AppointmentStatus } from '@/features/appointments/types'
import {
  APPOINTMENT_STATUS_META,
  STATUS_TONE_CLASSES,
  statusLabel,
} from '@/features/appointments/utils/appointment-status'

const props = withDefaults(
  defineProps<{
    status: AppointmentStatus
    clinic?: boolean
    size?: 'sm' | 'md'
    label?: string
  }>(),
  { clinic: false, size: 'md', label: '' },
)

const meta = computed(() => APPOINTMENT_STATUS_META[props.status])
const tone = computed(() => STATUS_TONE_CLASSES[meta.value.tone])
const text = computed(() => props.label || statusLabel(props.status, props.clinic))
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset"
    :class="[tone.badge, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs']"
  >
    <span class="h-1.5 w-1.5 rounded-full" :class="tone.dot" aria-hidden="true" />
    {{ text }}
  </span>
</template>
