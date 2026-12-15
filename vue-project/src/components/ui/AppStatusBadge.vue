<script setup lang="ts">
import { computed, type Component } from 'vue'
import type { AppointmentStatus } from '@/features/appointments/types'
import {
  APPOINTMENT_STATUS_META,
  STATUS_TONE_CLASSES,
  statusLabel,
} from '@/features/appointments/utils/appointment-status'
import IconAccountOffOutline from '~icons/mdi/account-off-outline'
import IconCalendarCheck from '~icons/mdi/calendar-check'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconCheckBold from '~icons/mdi/check-bold'
import IconClockAlertOutline from '~icons/mdi/clock-alert-outline'
import IconCloseThick from '~icons/mdi/close-thick'
import IconProgressClock from '~icons/mdi/progress-clock'

const props = withDefaults(
  defineProps<{
    status: AppointmentStatus
    clinic?: boolean
    size?: 'sm' | 'md'
    label?: string
  }>(),
  { clinic: false, size: 'md', label: '' },
)

const STATUS_ICONS: Record<AppointmentStatus, Component> = {
  PENDING: IconClockAlertOutline,
  SCHEDULED: IconCalendarClock,
  CONFIRMED: IconCalendarCheck,
  IN_PROGRESS: IconProgressClock,
  COMPLETED: IconCheckBold,
  CANCELLED: IconCloseThick,
  NO_SHOW: IconAccountOffOutline,
}

const meta = computed(() => APPOINTMENT_STATUS_META[props.status])
const tone = computed(() => STATUS_TONE_CLASSES[meta.value.tone])
const text = computed(() => props.label || statusLabel(props.status, props.clinic))
const icon = computed(() => STATUS_ICONS[props.status])
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full font-semibold ring-1 ring-inset"
    :class="[tone.badge, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs']"
  >
    <component
      :is="icon"
      class="shrink-0"
      :class="size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'"
      aria-hidden="true"
    />
    {{ text }}
  </span>
</template>
