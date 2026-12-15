<script setup>
import { computed } from 'vue'

const props = defineProps({
  buttonText: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'button'
  },
  variant: {
    type: String,
    default: 'primary',
    validator: (val) => ['primary', 'secondary', 'outline', 'white', 'dark'].includes(val)
  },
  size: {
    type: String,
    default: 'md',
    validator: (val) => ['sm', 'md', 'lg'].includes(val)
  },
  disabled: {
    type: Boolean,
    default: false
  },
  block: {
    type: Boolean,
    default: false
  }
})

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'secondary':
      return 'bg-[#6A5ACD]/15 text-[#B8A7FF] hover:bg-[#6A5ACD]/25 active:bg-[#6A5ACD]/30 focus:ring-[#B8A7FF]'
    case 'outline':
      return 'border border-[#6A5ACD]/50 text-[#B8A7FF] hover:bg-[#6A5ACD]/10 active:bg-[#6A5ACD]/15 focus:ring-[#B8A7FF]'
    case 'white':
      return 'bg-white text-neutral-900 hover:bg-neutral-200 active:bg-neutral-300 shadow-md focus:ring-white'
    case 'dark':
      return 'border border-[#6A5ACD]/30 bg-neutral-900 text-white hover:bg-neutral-800 active:bg-neutral-950 focus:ring-[#B8A7FF]'
    case 'primary':
    default:
      return 'bg-[#6A5ACD] text-white hover:bg-[#7c6dd8] active:bg-[#5a4bb8] shadow-sm focus:ring-[#B8A7FF]'
  }
})

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'px-3 py-1.5 text-xs font-medium'
    case 'lg':
      return 'px-6 py-3.5 text-base font-semibold'
    case 'md':
    default:
      return 'px-4 py-2.5 text-sm font-medium'
  }
})
</script>

<template>
  <button 
    :type="type"
    :disabled="disabled"
    :class="[
      'inline-flex cursor-pointer items-center justify-center rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-neutral-950 disabled:cursor-not-allowed disabled:opacity-50',
      variantClasses,
      sizeClasses,
      block ? 'w-full' : ''
    ]"
  >
    <slot>{{ buttonText }}</slot>
  </button>
</template>
