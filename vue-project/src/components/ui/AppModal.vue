<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    description?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    tone?: 'brand' | 'neutral' | 'danger'
    closeOnBackdrop?: boolean
    closeOnEsc?: boolean
    showClose?: boolean
  }>(),
  {
    title: '',
    description: '',
    size: 'md',
    tone: 'brand',
    closeOnBackdrop: true,
    closeOnEsc: true,
    showClose: true,
  },
)

const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
const titleId = `app-modal-title-${Math.random().toString(36).slice(2, 9)}`
const focusableSelector =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'

let lastFocused: HTMLElement | null = null
let previousOverflow = ''

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'sm:max-w-md'
    case 'lg':
      return 'sm:max-w-3xl'
    case 'xl':
      return 'sm:max-w-5xl'
    case 'md':
    default:
      return 'sm:max-w-2xl'
  }
})

const toneClass = computed(() => {
  switch (props.tone) {
    case 'danger':
      return 'bg-rose-600'
    case 'neutral':
      return 'bg-neutral-800'
    case 'brand':
    default:
      return 'bg-[#6A5ACD]'
  }
})

function close(): void {
  emit('close')
}

function onBackdrop(): void {
  if (props.closeOnBackdrop) {
    close()
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.closeOnEsc) {
    event.preventDefault()
    close()
    return
  }

  if (event.key !== 'Tab' || !panel.value) {
    return
  }

  const items = Array.from(
    panel.value.querySelectorAll<HTMLElement>(focusableSelector),
  ).filter((element) => element.offsetParent !== null)

  if (items.length === 0) {
    return
  }

  const first = items[0]
  const last = items[items.length - 1]

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

async function openModal(): Promise<void> {
  lastFocused = document.activeElement as HTMLElement | null
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  const first = panel.value?.querySelector<HTMLElement>(focusableSelector)
  first?.focus()
}

function closeModal(): void {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = previousOverflow
  lastFocused?.focus()
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      void openModal()
    } else {
      closeModal()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (props.open) {
    closeModal()
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      >
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          aria-hidden="true"
          @click="onBackdrop"
        />

        <section
          ref="panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          class="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-neutral-900 shadow-2xl shadow-black/60 ring-1 ring-[#6A5ACD]/25 sm:rounded-3xl"
          :class="sizeClass"
        >
          <header
            v-if="title || description || showClose || $slots.header"
            class="flex items-start justify-between gap-4 border-b border-[#6A5ACD]/20 px-5 py-4 sm:px-6"
          >
            <slot name="header">
              <div class="min-w-0">
                <h2
                  v-if="title"
                  :id="titleId"
                  class="text-lg font-bold tracking-tight text-white"
                >
                  {{ title }}
                </h2>
                <p v-if="description" class="mt-1 text-sm leading-relaxed text-neutral-400">
                  {{ description }}
                </p>
              </div>
            </slot>

            <button
              v-if="showClose"
              type="button"
              class="-mr-1 rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-800 hover:text-white"
              aria-label="Cerrar"
              @click="close"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            <slot />
          </div>

          <footer
            v-if="$slots.footer"
            class="flex flex-col-reverse gap-2 border-t border-[#6A5ACD]/20 bg-neutral-950/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6"
          >
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
