<script setup lang="ts">
import { computed } from 'vue'
import { appointmentDateParts } from '@/features/appointments/utils/appointment-format'

const props = withDefaults(
  defineProps<{
    iso: string
    muted?: boolean
    showYear?: boolean
  }>(),
  { muted: false, showYear: false },
)

const parts = computed(() => appointmentDateParts(props.iso))
</script>

<template>
  <div
    :class="[
      'flex w-14 shrink-0 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center',
      muted
        ? 'border-white/10 bg-neutral-950/60'
        : 'border-[#6A5ACD]/25 bg-[#6A5ACD]/10',
    ]"
  >
    <span
      :class="[
        'text-[10px] font-bold uppercase tracking-wide',
        muted ? 'text-neutral-500' : 'text-[#B8A7FF]',
      ]"
    >
      {{ parts.weekday }}
    </span>
    <span
      :class="[
        'text-xl font-black leading-tight',
        muted ? 'text-neutral-300' : 'text-white',
      ]"
    >
      {{ parts.day }}
    </span>
    <span class="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
      {{ parts.month }}
    </span>
    <span v-if="showYear" class="text-[10px] font-medium text-neutral-600">
      {{ parts.year }}
    </span>
  </div>
</template>
