<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuth } from '@/features/auth/composables/useAuth'
import {
  defaultPortalForRole,
  portalLabelForRole,
  roleLabel,
} from '@/features/auth/portal'

const emit = defineEmits(['open-booking'])
const router = useRouter()
const isMobileMenuOpen = ref(false)
const { user, isAuthenticated, logout } = useAuth()

const panelRoute = computed(() => defaultPortalForRole(user.value?.role))
const panelLabel = computed(() => portalLabelForRole(user.value?.role))
const userRole = computed(() => roleLabel(user.value?.role))

function toggleMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

async function handleLogout() {
  await logout()
  isMobileMenuOpen.value = false
  await router.replace('/')
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-[#6A5ACD]/25 bg-neutral-950/95 text-white shadow-sm backdrop-blur-md">
    <nav class="mx-auto flex max-w-screen-xl items-center justify-between px-4 py-3 lg:px-6">
      <RouterLink to="/" class="flex items-center space-x-3">
        <img src="@/assets/logo-isotipo.jpg" class="h-9 w-9 rounded-lg object-contain mix-blend-screen" alt="Isotipo MiTurno" />
        <span class="self-center text-lg font-extrabold tracking-tight text-white">MiTurno</span>
      </RouterLink>

      <div class="hidden items-center space-x-7 text-sm font-medium lg:flex">
        <a href="#especialidades" class="text-neutral-400 transition-colors hover:text-[#B8A7FF]">Especialidades</a>
        <a href="#beneficios" class="text-neutral-400 transition-colors hover:text-[#B8A7FF]">Beneficios</a>
        <a href="#como-funciona" class="text-neutral-400 transition-colors hover:text-[#B8A7FF]">Cómo Funciona</a>
        <a href="#faq" class="text-neutral-400 transition-colors hover:text-[#B8A7FF]">FAQ</a>
      </div>

      <div class="flex items-center space-x-3">
        <template v-if="isAuthenticated">
          <span class="hidden items-center rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-200 sm:inline-flex">
            {{ user?.username }} · {{ userRole }}
          </span>
          <RouterLink
            :to="panelRoute"
            class="hidden px-3 py-2 text-sm font-semibold text-[#B8A7FF] transition-colors hover:text-white sm:inline-flex"
          >
            {{ panelLabel }}
          </RouterLink>
          <button
            class="hidden px-3 py-2 text-sm font-medium text-neutral-400 transition-colors hover:text-white sm:inline-flex"
            @click="handleLogout"
          >
            Cerrar sesión
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/login"
            class="hidden px-3 py-2 text-sm font-medium text-neutral-400 transition-colors hover:text-white sm:inline-flex"
          >
            Iniciar sesión
          </RouterLink>
          <RouterLink
            to="/registro"
            class="hidden px-3 py-2 text-sm font-semibold text-[#B8A7FF] transition-colors hover:text-white sm:inline-flex"
          >
            Crear cuenta
          </RouterLink>
        </template>
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-[#6A5ACD] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#7c6dd8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
          @click="$emit('open-booking')"
        >
          Reservar Cita
        </button>

        <button
          @click="toggleMenu"
          type="button"
          class="inline-flex items-center rounded-lg p-2 text-sm text-neutral-400 hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD] lg:hidden"
          :aria-expanded="isMobileMenuOpen"
        >
          <span class="sr-only">Abrir menú principal</span>
          <svg v-if="!isMobileMenuOpen" class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <svg v-else class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </nav>

    <!-- Mobile Navigation Menu -->
    <div v-if="isMobileMenuOpen" class="space-y-3 border-b border-[#6A5ACD]/25 bg-neutral-950 px-4 pt-2 pb-6 lg:hidden">
      <a href="#especialidades" @click="isMobileMenuOpen = false" class="block py-2 font-medium text-neutral-400 hover:text-[#B8A7FF]">Especialidades</a>
      <a href="#beneficios" @click="isMobileMenuOpen = false" class="block py-2 font-medium text-neutral-400 hover:text-[#B8A7FF]">Beneficios</a>
      <a href="#como-funciona" @click="isMobileMenuOpen = false" class="block py-2 font-medium text-neutral-400 hover:text-[#B8A7FF]">Cómo Funciona</a>
      <a href="#faq" @click="isMobileMenuOpen = false" class="block py-2 font-medium text-neutral-400 hover:text-[#B8A7FF]">FAQ</a>
      <template v-if="!isAuthenticated">
        <RouterLink
          to="/login"
          @click="isMobileMenuOpen = false"
          class="block py-2 font-medium text-neutral-400 hover:text-[#B8A7FF]"
        >
          Iniciar sesión
        </RouterLink>
        <RouterLink
          to="/registro"
          @click="isMobileMenuOpen = false"
          class="block py-2 font-semibold text-[#B8A7FF] hover:text-white"
        >
          Crear cuenta
        </RouterLink>
      </template>
      <template v-else>
        <RouterLink
          :to="panelRoute"
          @click="isMobileMenuOpen = false"
          class="block py-2 font-semibold text-[#B8A7FF] hover:text-white"
        >
          {{ panelLabel }}
        </RouterLink>
        <button
          type="button"
          @click="handleLogout"
          class="block w-full py-2 text-left font-medium text-neutral-400 hover:text-[#B8A7FF]"
        >
          Cerrar sesión
        </button>
      </template>
    </div>
  </header>
</template>
