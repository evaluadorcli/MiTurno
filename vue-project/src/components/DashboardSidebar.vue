<script setup>
import { computed } from 'vue'
import IconHomeOutline from '~icons/mdi/home-outline'
import IconCalendarMonthOutline from '~icons/mdi/calendar-month-outline'
import IconClipboardTextHistoryOutline from '~icons/mdi/clipboard-text-history-outline'
import IconAccountOutline from '~icons/mdi/account-outline'
import IconCogOutline from '~icons/mdi/cog-outline'
import IconClose from '~icons/mdi/close'

const props = defineProps({
  currentView: {
    type: String,
    required: true
  },
  isMobileOpen: {
    type: Boolean,
    default: false
  },
  user: {
    type: Object,
    default: null
  }
})

defineEmits(['navigate', 'close-mobile'])

const displayName = computed(() => props.user?.username ?? 'Paciente')
const displayEmail = computed(() => props.user?.email ?? 'Sin correo registrado')
const initials = computed(() => {
  const value = props.user?.username ?? 'P'
  return value.slice(0, 2).toUpperCase()
})

const navGroups = [
  {
    label: 'Atención',
    items: [
      { id: 'dashboard', label: 'Inicio', icon: IconHomeOutline },
      { id: 'appointments', label: 'Mis citas', icon: IconCalendarMonthOutline },
      { id: 'history', label: 'Historial', icon: IconClipboardTextHistoryOutline }
    ]
  },
  {
    label: 'Cuenta',
    items: [
      { id: 'profile', label: 'Perfil', icon: IconAccountOutline },
      { id: 'settings', label: 'Configuración', icon: IconCogOutline }
    ]
  }
]
</script>

<template>
  <aside
    :class="[
      'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#6A5ACD]/20 bg-neutral-900 transition-transform duration-300 lg:translate-x-0',
      isMobileOpen ? 'translate-x-0' : '-translate-x-full'
    ]"
  >
    <div class="flex items-center justify-between border-b border-[#6A5ACD]/20 p-6">
      <RouterLink to="/" class="flex items-center gap-3">
        <img
          src="@/assets/logo-isotipo.jpg"
          class="h-9 w-9 rounded-lg object-cover mix-blend-screen"
          alt="Logo MiTurno"
        />
        <span class="text-xl font-bold tracking-tight text-white">MiTurno</span>
      </RouterLink>
      <button
        class="text-neutral-500 hover:text-white lg:hidden"
        aria-label="Cerrar menú"
        @click="$emit('close-mobile')"
      >
        <IconClose class="h-5 w-5" />
      </button>
    </div>

    <nav class="flex-1 overflow-y-auto px-4 py-4">
      <div v-for="group in navGroups" :key="group.label" class="mb-5 last:mb-0">
        <p class="px-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
          {{ group.label }}
        </p>
        <div class="space-y-1">
          <button
            v-for="item in group.items"
            :key="item.id"
            :class="[
              'flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors',
              currentView === item.id
                ? 'bg-[#6A5ACD]/15 font-semibold text-[#B8A7FF] ring-1 ring-[#6A5ACD]/30'
                : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
            ]"
            @click="$emit('navigate', item.id)"
          >
            <component :is="item.icon" class="h-5 w-5 shrink-0" />
            <span>{{ item.label }}</span>
          </button>
        </div>
      </div>
    </nav>

    <div class="border-t border-[#6A5ACD]/20 p-4">
      <div class="flex items-center gap-3 rounded-xl border border-[#6A5ACD]/20 bg-neutral-950 p-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-full bg-[#6A5ACD] font-bold text-white">
          {{ initials }}
        </div>
        <div class="overflow-hidden">
          <p class="truncate text-sm font-semibold text-white">{{ displayName }}</p>
          <p class="truncate text-xs text-neutral-500">{{ displayEmail }}</p>
        </div>
      </div>
    </div>
  </aside>
</template>
