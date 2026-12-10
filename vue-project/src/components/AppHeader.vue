<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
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
  <header class="sticky top-0 z-40 backdrop-blur-md bg-gray-900/95 border-b border-gray-800 text-white shadow-md">
    <nav class="max-w-screen-xl mx-auto px-4 lg:px-6 py-3.5 flex items-center justify-between">
      <RouterLink to="/" class="flex items-center space-x-3">
        <img src="@/assets/logoMI.png" class="h-9 w-auto" alt="Logo MiTurno" />
        <span class="self-center text-xl font-extrabold tracking-tight text-white">MiTurno</span>
      </RouterLink>

      <div class="hidden lg:flex items-center space-x-8 text-sm font-medium">
        <a href="#especialidades" class="text-gray-300 hover:text-emerald-400 transition-colors">Especialidades</a>
        <a href="#beneficios" class="text-gray-300 hover:text-emerald-400 transition-colors">Beneficios</a>
        <a href="#como-funciona" class="text-gray-300 hover:text-emerald-400 transition-colors">Cómo Funciona</a>
        <a href="#faq" class="text-gray-300 hover:text-emerald-400 transition-colors">FAQ</a>
      </div>

      <div class="flex items-center space-x-3">
        <template v-if="isAuthenticated">
          <span class="hidden sm:inline-flex items-center rounded-full bg-gray-800 px-3 py-1.5 text-sm text-gray-200">
            {{ user?.username }} · {{ userRole }}
          </span>
          <RouterLink
            :to="panelRoute"
            class="hidden sm:inline-flex text-sm font-semibold text-emerald-400 hover:text-emerald-300 px-3 py-2 transition-colors"
          >
            {{ panelLabel }}
          </RouterLink>
          <button
            class="hidden sm:inline-flex text-sm font-medium text-gray-300 hover:text-white px-3 py-2 transition-colors"
            @click="handleLogout"
          >
            Cerrar sesión
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/login"
            class="hidden sm:inline-flex text-sm font-medium text-gray-300 hover:text-white px-3 py-2 transition-colors"
          >
            Iniciar sesión
          </RouterLink>
          <RouterLink
            to="/registro"
            class="hidden sm:inline-flex text-sm font-semibold text-emerald-400 hover:text-emerald-300 px-3 py-2 transition-colors"
          >
            Crear cuenta
          </RouterLink>
        </template>
        <BaseButton buttonText="Reservar Cita" size="sm" @click="$emit('open-booking')" />

        <button 
          @click="toggleMenu"
          type="button" 
          class="inline-flex items-center p-2 text-sm text-gray-400 rounded-lg lg:hidden hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-700" 
          :aria-expanded="isMobileMenuOpen"
        >
          <span class="sr-only">Abrir menú principal</span>
          <svg v-if="!isMobileMenuOpen" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </nav>

    <!-- Mobile Navigation Menu -->
    <div v-if="isMobileMenuOpen" class="lg:hidden bg-gray-900 border-b border-gray-800 px-4 pt-2 pb-6 space-y-3">
      <a href="#especialidades" @click="isMobileMenuOpen = false" class="block py-2 text-gray-300 hover:text-emerald-400 font-medium">Especialidades</a>
      <a href="#beneficios" @click="isMobileMenuOpen = false" class="block py-2 text-gray-300 hover:text-emerald-400 font-medium">Beneficios</a>
      <a href="#como-funciona" @click="isMobileMenuOpen = false" class="block py-2 text-gray-300 hover:text-emerald-400 font-medium">Cómo Funciona</a>
      <a href="#faq" @click="isMobileMenuOpen = false" class="block py-2 text-gray-300 hover:text-emerald-400 font-medium">FAQ</a>
      <template v-if="!isAuthenticated">
        <RouterLink
          to="/login"
          @click="isMobileMenuOpen = false"
          class="block py-2 text-gray-300 hover:text-emerald-400 font-medium"
        >
          Iniciar sesión
        </RouterLink>
        <RouterLink
          to="/registro"
          @click="isMobileMenuOpen = false"
          class="block py-2 font-semibold text-emerald-400 hover:text-emerald-300"
        >
          Crear cuenta
        </RouterLink>
      </template>
      <template v-else>
        <RouterLink
          :to="panelRoute"
          @click="isMobileMenuOpen = false"
          class="block py-2 text-emerald-400 hover:text-emerald-300 font-semibold"
        >
          {{ panelLabel }}
        </RouterLink>
        <button
          type="button"
          @click="handleLogout"
          class="block w-full text-left py-2 text-gray-300 hover:text-emerald-400 font-medium"
        >
          Cerrar sesión
        </button>
      </template>
    </div>
  </header>
</template>
