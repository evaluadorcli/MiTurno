<script setup lang="ts">
import type { Component } from 'vue'
import IconInboxOutline from '~icons/mdi/inbox-outline'

withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: Component
  }>(),
  { description: '', icon: () => IconInboxOutline },
)
</script>

<template>
  <div class="app-card flex flex-col items-center justify-center px-6 py-12 text-center">
    <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6A5ACD]/15 text-[#B8A7FF]">
      <component :is="icon" class="h-7 w-7" />
    </div>
    <h3 class="mt-4 text-base font-bold text-white">{{ title }}</h3>
    <p v-if="description" class="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-400">
      {{ description }}
    </p>
    <div v-if="$slots.default" class="mt-5">
      <slot />
    </div>
  </div>
</template>
