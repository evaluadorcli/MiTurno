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
  <header class="sticky top-0 z-30 flex items-center justify-between border-b border-[#6A5ACD]/20 bg-neutral-950/95 px-5 py-3.5 backdrop-blur-md sm:px-6">
    <div class="flex max-w-xl flex-1 items-center gap-4">
      <button
        class="text-neutral-400 hover:text-white focus:outline-none lg:hidden"
        aria-label="Abrir menú"
        @click="$emit('toggle-mobile')"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div class="hidden items-center gap-2 text-sm font-semibold text-neutral-300 sm:flex">
        <IconHospitalBuilding class="h-5 w-5 text-[#B8A7FF]" />
        Panel institucional
      </div>
    </div>

    <div class="flex items-center gap-3">
      <button
        v-if="canCreateAppointment"
        class="hidden cursor-pointer items-center gap-1.5 rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#7c6dd8] md:inline-flex"
        @click="$emit('open-new-appointment')"
      >
        <IconPlus class="h-4 w-4" />
        <span>Nueva cita</span>
      </button>

      <div v-if="canViewNotifications" class="relative">
        <button
          class="relative cursor-pointer rounded-xl border border-[#6A5ACD]/25 bg-neutral-900 p-2.5 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
          aria-label="Notificaciones"
          @click="showNotifications = !showNotifications"
        >
          <IconBellOutline class="h-5 w-5" />
        </button>

        <div
          v-if="showNotifications"
          class="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-[#6A5ACD]/25 bg-neutral-900 py-3 shadow-xl shadow-black/50"
        >
          <div class="flex items-center justify-between gap-3 border-b border-[#6A5ACD]/20 px-4 pb-2">
            <h4 class="text-sm font-bold text-white">Notificaciones</h4>
            <button
              type="button"
              class="text-neutral-500 transition-colors hover:text-[#B8A7FF] disabled:opacity-50"
              :disabled="notificationsLoading"
              aria-label="Actualizar notificaciones"
              @click="loadNotifications"
            >
              <IconRefresh class="h-4 w-4" />
            </button>
          </div>

          <div class="max-h-72 overflow-y-auto">
            <p v-if="notificationsLoading" class="px-4 py-4 text-xs text-neutral-400">
              Cargando notificaciones…
            </p>
            <p v-else-if="notificationsError" class="px-4 py-4 text-xs text-rose-400">
              {{ notificationsError }}
            </p>
            <p v-else-if="notifications.length === 0" class="px-4 py-4 text-xs text-neutral-400">
              No hay notificaciones registradas.
            </p>
            <template v-else>
              <div
                v-for="notification in notifications"
                :key="notification.id"
                class="border-t border-white/5 p-3 first:border-t-0"
              >
                <div class="flex items-start gap-2">
                  <IconWhatsapp
                    v-if="notification.channel === 'WHATSAPP'"
                    class="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  />
                  <IconEmailOutline v-else class="mt-0.5 h-4 w-4 shrink-0 text-[#B8A7FF]" />
                  <div class="min-w-0">
                    <p class="truncate text-xs font-bold text-white">
                      {{ notification.subject ?? notification.type }}
                    </p>
                    <p class="mt-1 line-clamp-2 text-xs text-neutral-400">{{ notification.body }}</p>
                    <p class="mt-1 text-[10px] text-neutral-500">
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

      <div class="flex items-center gap-3 border-l border-[#6A5ACD]/20 pl-2">
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6A5ACD] text-sm font-bold text-white">
          {{ userInitials }}
        </div>
        <div class="hidden md:block">
          <p class="text-xs leading-tight font-bold text-white">{{ userName }}</p>
          <p class="text-[10px] font-medium text-neutral-400">{{ roleLabel }}</p>
        </div>
        <button
          type="button"
          class="rounded-lg px-2 py-1 text-xs font-semibold text-neutral-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
          @click="$emit('logout')"
        >
          Salir
        </button>
      </div>
    </div>
  </header>
</template>
