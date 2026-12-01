<script setup>
import { ref } from 'vue'
import IconHandWave from '~icons/mdi/hand-wave'
import IconBellOutline from '~icons/mdi/bell-outline'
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

const showNotifications = ref(false)
const showUserMenu = ref(false)

const notifications = [
  { id: 1, title: 'Recordatorio de cita', desc: 'Mañana a las 10:00 AM con Dr. Roberto Gómez', time: 'Hace 1h' },
  { id: 2, title: 'Cita confirmada', desc: 'Tu turno de Dermatología fue agendado exitosamente.', time: 'Ayer' }
]
</script>

<template>
  <header class="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between shadow-xs">
    <div class="flex items-center space-x-4">
      <button @click="$emit('toggle-mobile')" class="lg:hidden text-gray-600 hover:text-gray-900 focus:outline-none">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Hola, {{ userName }}
          <IconHandWave class="inline-block h-6 w-6 text-amber-500 align-text-bottom" />
        </h1>
        <p class="text-xs sm:text-sm text-gray-500">Bienvenido a tu panel personal de salud</p>
      </div>
    </div>

    <!-- Right Side Actions -->
    <div class="flex items-center space-x-4 relative">
      <RouterLink
        :to="{ name: 'patient-book-appointment' }"
        class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
      >
        <IconPlus class="h-4 w-4" />
        <span class="hidden sm:inline">Agendar cita</span>
      </RouterLink>

      <!-- Notifications dropdown -->
      <div class="relative">
        <button 
          @click="showNotifications = !showNotifications; showUserMenu = false"
          class="relative p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 transition-colors"
          aria-label="Notificaciones"
        >
          <IconBellOutline class="h-5 w-5" />
          <span class="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white"></span>
        </button>

        <div v-if="showNotifications" class="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50">
          <div class="px-4 pb-2 border-b border-gray-100 flex items-center justify-between">
            <h4 class="font-bold text-gray-900 text-sm">Notificaciones</h4>
            <span class="text-xs text-emerald-600 font-semibold cursor-pointer">Marcar leídas</span>
          </div>
          <div class="divide-y divide-gray-50 max-h-72 overflow-y-auto">
            <div v-for="n in notifications" :key="n.id" class="p-3 hover:bg-gray-50 transition-colors cursor-pointer">
              <p class="text-xs font-bold text-gray-900">{{ n.title }}</p>
              <p class="text-xs text-gray-600 mt-0.5">{{ n.desc }}</p>
              <span class="text-[10px] text-gray-400 mt-1 block">{{ n.time }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- User Profile Dropdown -->
      <div class="relative">
        <button 
          @click="showUserMenu = !showUserMenu; showNotifications = false"
          class="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <div class="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shadow-sm">
            {{ userInitials }}
          </div>
          <span class="hidden sm:inline font-semibold text-sm text-gray-700">{{ userName }}</span>
        </button>

        <div v-if="showUserMenu" class="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
          <div class="px-4 py-2 border-b border-gray-100">
            <p class="text-sm font-bold text-gray-900">{{ userName }}</p>
            <p class="text-xs text-gray-500">{{ roleLabel }}</p>
          </div>
          <button @click="$emit('navigate', 'profile'); showUserMenu = false" class="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Mi Perfil</button>
          <button @click="$emit('navigate', 'settings'); showUserMenu = false" class="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Configuración</button>
          <div class="border-t border-gray-100 my-1"></div>
          <button @click="$emit('logout')" class="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Cerrar sesión</button>
        </div>
      </div>
    </div>
  </header>
</template>
