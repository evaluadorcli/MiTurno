<script setup>
import { computed } from 'vue'
import IconViewDashboardOutline from '~icons/mdi/view-dashboard-outline'
import IconCalendarMonthOutline from '~icons/mdi/calendar-month-outline'
import IconClipboardCheckOutline from '~icons/mdi/clipboard-check-outline'
import IconAccountGroupOutline from '~icons/mdi/account-group-outline'
import IconTimerSand from '~icons/mdi/timer-sand'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconTagMultipleOutline from '~icons/mdi/tag-multiple-outline'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconChartLine from '~icons/mdi/chart-line'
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
  },
  hospitalName: {
    type: String,
    default: 'Clínica Central'
  },
  roleLabel: {
    type: String,
    default: 'Administrador'
  }
})

defineEmits(['navigate', 'close-mobile'])

const displayName = computed(() => props.user?.username ?? 'Administrador')
const initials = computed(() => {
  const value = props.user?.username ?? 'AD'
  return value.slice(0, 2).toUpperCase()
})

const navGroups = [
  {
    label: 'Operación',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: IconViewDashboardOutline },
      { id: 'agenda', label: 'Agenda', icon: IconCalendarMonthOutline },
      { id: 'appointments', label: 'Citas', icon: IconClipboardCheckOutline },
      { id: 'patients', label: 'Pacientes', icon: IconAccountGroupOutline },
      { id: 'waiting-room', label: 'Sala de espera', icon: IconTimerSand }
    ]
  },
  {
    label: 'Gestión',
    items: [
      { id: 'staff', label: 'Médicos y personal', icon: IconStethoscope },
      { id: 'specialties', label: 'Especialidades', icon: IconTagMultipleOutline },
      { id: 'schedule', label: 'Horarios', icon: IconCalendarClock },
      { id: 'reports', label: 'Reportes', icon: IconChartLine },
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
        <div class="min-w-0">
          <span class="block leading-none font-extrabold tracking-tight text-white">MiTurno</span>
          <span class="mt-1 block truncate text-[11px] font-semibold tracking-wide text-[#B8A7FF]">
            {{ hospitalName }}
          </span>
        </div>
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
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6A5ACD] text-sm font-bold text-white">
          {{ initials }}
        </div>
        <div class="overflow-hidden">
          <p class="truncate text-xs font-bold text-white">{{ displayName }}</p>
          <p class="truncate text-[10px] font-semibold text-[#B8A7FF]">{{ roleLabel }}</p>
        </div>
      </div>
    </div>
  </aside>
</template>
