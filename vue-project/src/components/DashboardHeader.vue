<script setup>
import { ref } from 'vue'
import IconMenu from '~icons/mdi/menu'
import IconAccountOutline from '~icons/mdi/account-outline'
import IconCogOutline from '~icons/mdi/cog-outline'
import IconLogout from '~icons/mdi/logout'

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
  <header class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#6A5ACD]/20 bg-neutral-950/90 px-4 py-3 backdrop-blur-md sm:px-6">
    <div class="flex min-w-0 items-center gap-3">
      <button
        class="text-neutral-400 transition-colors hover:text-white focus:outline-none lg:hidden"
        aria-label="Abrir menú"
        @click="$emit('toggle-mobile')"
      >
        <IconMenu class="h-6 w-6" />
      </button>
      <RouterLink to="/portal/paciente" class="flex items-center gap-2 lg:hidden">
        <img
          src="@/assets/logo-isotipo.jpg"
          class="h-8 w-8 rounded-lg object-cover mix-blend-screen"
          alt="Logo MiTurno"
        />
        <span class="text-base font-extrabold tracking-tight text-white">MiTurno</span>
      </RouterLink>
      <p class="hidden text-sm font-semibold text-neutral-300 lg:block">Portal del paciente</p>
    </div>

    <div class="relative flex items-center gap-2">
      <button
        class="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-neutral-800"
        @click="showUserMenu = !showUserMenu"
      >
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6A5ACD] text-sm font-bold text-white">
          {{ userInitials }}
        </div>
        <span class="hidden text-sm font-semibold text-neutral-200 sm:inline">{{ userName }}</span>
      </button>

      <div
        v-if="showUserMenu"
        class="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[#6A5ACD]/25 bg-neutral-900 py-2 shadow-xl shadow-black/50"
      >
        <div class="border-b border-[#6A5ACD]/20 px-4 py-2">
          <p class="text-sm font-bold text-white">{{ userName }}</p>
          <p class="text-xs text-neutral-400">{{ roleLabel }}</p>
        </div>
        <button
          class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
          @click="$emit('navigate', 'profile'); showUserMenu = false"
        >
          <IconAccountOutline class="h-4 w-4" />
          Mi perfil
        </button>
        <button
          class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
          @click="$emit('navigate', 'settings'); showUserMenu = false"
        >
          <IconCogOutline class="h-4 w-4" />
          Configuración
        </button>
        <div class="my-1 border-t border-[#6A5ACD]/20"></div>
        <button
          class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-rose-400 hover:bg-rose-500/10"
          @click="$emit('logout')"
        >
          <IconLogout class="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  </header>
</template>
