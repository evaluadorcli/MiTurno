<script setup lang="ts">
import AppModal from './AppModal.vue'
import IconAlertOutline from '~icons/mdi/alert-outline'

withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    tone?: 'brand' | 'danger'
    loading?: boolean
    error?: string
  }>(),
  {
    confirmLabel: 'Confirmar',
    cancelLabel: 'Cancelar',
    tone: 'brand',
    loading: false,
    error: '',
  },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <AppModal
    :open="open"
    :title="title"
    size="sm"
    :tone="tone === 'danger' ? 'danger' : 'neutral'"
    :close-on-backdrop="!loading"
    :close-on-esc="!loading"
    @close="emit('cancel')"
  >
    <div class="flex gap-3">
      <div
        :class="[
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
          tone === 'danger'
            ? 'bg-rose-50 text-rose-600'
            : 'bg-emerald-50 text-emerald-600',
        ]"
      >
        <IconAlertOutline class="h-6 w-6" />
      </div>
      <p class="pt-1 text-sm leading-relaxed text-slate-600">{{ message }}</p>
    </div>

    <p
      v-if="error"
      class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
      role="alert"
    >
      {{ error }}
    </p>

    <template #footer>
      <button
        type="button"
        class="app-btn-secondary"
        :disabled="loading"
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </button>
      <button
        type="button"
        :class="tone === 'danger' ? 'app-btn-danger' : 'app-btn-primary'"
        :disabled="loading"
        @click="emit('confirm')"
      >
        {{ loading ? 'Procesando…' : confirmLabel }}
      </button>
    </template>
  </AppModal>
</template>
