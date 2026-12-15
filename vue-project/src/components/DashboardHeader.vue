<script setup>
import { ref } from 'vue'
import IconHandWave from '~icons/mdi/hand-wave'
import IconPlus from '~icons/mdi/plus'

defineProps({
  userName: {
    type: String,
    default: 'Paciente'
  },
  userInitials: {
    type: String,
    default: 'PA'
  },
  roleLabel: {
    type: String,
    default: 'Paciente'
  }
})

defineEmits(['toggle-mobile', 'logout', 'navigate'])

const showUserMenu = ref(false)
</script>

<template>
  <header class="sticky top-0 z-30 flex items-center justify-between border-b border-[#6A5ACD]/20 bg-neutral-950/90 px-5 py-4 backdrop-blur-md sm:px-6">
    <div class="flex items-center gap-4">
      <button
        class="text-neutral-400 hover:text-white focus:outline-none lg:hidden"
        aria-label="Abrir menú"
        @click="$emit('toggle-mobile')"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div>
        <h1 class="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Hola, {{ userName }}
          <IconHandWave class="inline-block h-6 w-6 align-text-bottom text-amber-400" />
        </h1>
        <p class="text-xs text-neutral-400 sm:text-sm">Bienvenido a tu panel personal de salud</p>
      </div>
    </div>

    <div class="relative flex items-center gap-3 sm:gap-4">
      <RouterLink
        :to="{ name: 'patient-book-appointment' }"
        class="inline-flex items-center gap-1.5 rounded-xl bg-[#6A5ACD] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8]"
      >
        <IconPlus class="h-4 w-4" />
        <span class="hidden sm:inline">Agendar cita</span>
      </RouterLink>

      <div class="relative">
        <button
          class="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-neutral-800"
          @click="showUserMenu = !showUserMenu"
        >
          <div class="flex h-10 w-10 items-center justify-center rounded-full bg-[#6A5ACD] font-bold text-white">
            {{ userInitials }}
          </div>
          <span class="hidden text-sm font-semibold text-neutral-200 sm:inline">{{ userName }}</span>
        </button>

        <div
          v-if="showUserMenu"
          class="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[#6A5ACD]/25 bg-neutral-900 py-2 shadow-xl shadow-black/50"
        >
          <div class="border-b border-[#6A5ACD]/20 px-4 py-2">
            <p class="text-sm font-bold text-white">{{ userName }}</p>
            <p class="text-xs text-neutral-400">{{ roleLabel }}</p>
          </div>
          <button
            class="block w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
            @click="$emit('navigate', 'profile'); showUserMenu = false"
          >
            Mi perfil
          </button>
          <button
            class="block w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
            @click="$emit('navigate', 'settings'); showUserMenu = false"
          >
            Configuración
          </button>
          <div class="my-1 border-t border-[#6A5ACD]/20"></div>
          <button
            class="block w-full px-4 py-2 text-left text-sm text-rose-400 hover:bg-rose-500/10"
            @click="$emit('logout')"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
