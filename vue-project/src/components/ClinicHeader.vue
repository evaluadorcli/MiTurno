<script setup lang="ts">
import { ref, watch } from 'vue'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconBellOutline from '~icons/mdi/bell-outline'
import IconPlus from '~icons/mdi/plus'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconWhatsapp from '~icons/mdi/whatsapp'
import IconRefresh from '~icons/mdi/refresh'
import { ApiError } from '@/services/http'
import { notificationsService } from '@/features/notifications/services/notifications.service'
import {
  NOTIFICATION_STATUS_LABELS,
  type NotificationRecord,
} from '@/features/notifications/types'

defineProps({
  userName: {
    type: String,
    default: 'Administrador'
  },
  userInitials: {
    type: String,
    default: 'AD'
  },
  roleLabel: {
    type: String,
    default: 'Administrador'
  },
  canCreateAppointment: {
    type: Boolean,
    default: true
  },
  canViewNotifications: {
    type: Boolean,
    default: false
  }
})

defineEmits(['toggle-mobile', 'open-new-appointment', 'logout'])

const showNotifications = ref(false)
const notifications = ref<NotificationRecord[]>([])
const notificationsLoading = ref(false)
const notificationsError = ref('')
const notificationsLoaded = ref(false)

const notificationDateFormatter = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function formatNotificationDate(value: string): string {
  return notificationDateFormatter.format(new Date(value))
}

async function loadNotifications(): Promise<void> {
  if (notificationsLoading.value) {
    return
  }
  notificationsLoading.value = true
  notificationsError.value = ''
  try {
    const page = await notificationsService.list({ limit: 6 })
    notifications.value = page.items
    notificationsLoaded.value = true
  } catch (exception) {
    notificationsError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las notificaciones'
  } finally {
    notificationsLoading.value = false
  }
}

watch(showNotifications, (open) => {
  if (open && !notificationsLoaded.value) {
    void loadNotifications()
  }
})
</script>

<template>
  <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 px-6 py-3.5 flex items-center justify-between shadow-xs">
    <div class="flex items-center space-x-4 flex-1 max-w-xl">
      <button @click="$emit('toggle-mobile')" class="lg:hidden text-gray-600 hover:text-gray-900 focus:outline-none">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div class="hidden sm:flex items-center gap-2 text-sm font-semibold text-gray-700">
        <IconHospitalBuilding class="h-5 w-5 text-blue-600" />
        Panel institucional
      </div>
    </div>

    <!-- Right Actions -->
    <div class="flex items-center space-x-3">
      <!-- Quick Action Button -->
      <button
        v-if="canCreateAppointment"
        @click="$emit('open-new-appointment')"
        class="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition-all cursor-pointer hidden md:inline-flex items-center space-x-1.5"
      >
        <IconPlus class="h-4 w-4" />
        <span>Nueva Cita</span>
      </button>

      <!-- Notifications Dropdown -->
      <div v-if="canViewNotifications" class="relative">
        <button
          @click="showNotifications = !showNotifications"
          class="relative p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer"
          aria-label="Notificaciones"
        >
          <IconBellOutline class="h-5 w-5" />
        </button>

        <div v-if="showNotifications" class="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50">
          <div class="px-4 pb-2 border-b border-gray-100 flex items-center justify-between gap-3">
            <h4 class="font-bold text-gray-900 text-sm">Notificaciones</h4>
            <button
              type="button"
              class="text-gray-400 hover:text-blue-600 transition-colors disabled:opacity-50"
              :disabled="notificationsLoading"
              aria-label="Actualizar notificaciones"
              @click="loadNotifications"
            >
              <IconRefresh class="h-4 w-4" />
            </button>
          </div>

          <div class="max-h-72 overflow-y-auto">
            <p v-if="notificationsLoading" class="px-4 py-4 text-xs text-gray-500">
              Cargando notificaciones…
            </p>
            <p v-else-if="notificationsError" class="px-4 py-4 text-xs text-red-600">
              {{ notificationsError }}
            </p>
            <p v-else-if="notifications.length === 0" class="px-4 py-4 text-xs text-gray-500">
              No hay notificaciones registradas.
            </p>
            <template v-else>
              <div
                v-for="notification in notifications"
                :key="notification.id"
                class="border-t border-gray-50 p-3 first:border-t-0"
              >
                <div class="flex items-start gap-2">
                  <IconWhatsapp
                    v-if="notification.channel === 'WHATSAPP'"
                    class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                  />
                  <IconEmailOutline v-else class="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-gray-900 truncate">
                      {{ notification.subject ?? notification.type }}
                    </p>
                    <p class="text-xs text-gray-600 mt-1 line-clamp-2">{{ notification.body }}</p>
                    <p class="text-[10px] text-gray-400 mt-1">
                      {{ formatNotificationDate(notification.createdAt) }} ·
                      {{ NOTIFICATION_STATUS_LABELS[notification.status] }}
                    </p>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- User Info -->
      <div class="flex items-center space-x-3 pl-2 border-l border-gray-200">
        <div class="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
          {{ userInitials }}
        </div>
        <div class="hidden md:block">
          <p class="text-xs font-bold text-gray-900 leading-tight">{{ userName }}</p>
          <p class="text-[10px] text-gray-500 font-medium">{{ roleLabel }}</p>
        </div>
        <button
          type="button"
          class="text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
          @click="$emit('logout')"
        >
          Salir
        </button>
      </div>
    </div>
  </header>
</template>
