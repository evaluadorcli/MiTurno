<script setup lang="ts">
import { computed } from 'vue'
import IconAlertCircleOutline from '~icons/mdi/alert-circle-outline'
import IconCheckCircleOutline from '~icons/mdi/check-circle-outline'
import IconInformationOutline from '~icons/mdi/information-outline'

const props = withDefaults(
  defineProps<{
    tone?: 'info' | 'success' | 'warning' | 'danger'
    title?: string
  }>(),
  { tone: 'info', title: '' },
)

const styles = computed(() => {
  switch (props.tone) {
    case 'success':
      return {
        wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-900',
        icon: IconCheckCircleOutline,
      }
    case 'warning':
      return {
        wrapper: 'border-amber-200 bg-amber-50 text-amber-900',
        icon: IconAlertCircleOutline,
      }
    case 'danger':
      return {
        wrapper: 'border-rose-200 bg-rose-50 text-rose-900',
        icon: IconAlertCircleOutline,
      }
    case 'info':
    default:
      return {
        wrapper: 'border-sky-200 bg-sky-50 text-sky-900',
        icon: IconInformationOutline,
      }
  }
})
</script>

<template>
  <div
    class="flex gap-3 rounded-xl border px-4 py-3 text-sm"
    :class="styles.wrapper"
    role="alert"
  >
    <component :is="styles.icon" class="mt-0.5 h-5 w-5 shrink-0" />
    <div class="min-w-0">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div :class="{ 'mt-0.5': title }">
        <slot />
      </div>
    </div>
  </div>
</template>
