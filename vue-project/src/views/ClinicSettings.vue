<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ApiError } from '@/services/http'
import { useAuth } from '@/features/auth/composables/useAuth'
import { hospitalsService } from '@/features/hospitals/services/hospitals.service'
import type { Hospital } from '@/features/hospitals/types'
import { notificationsService } from '@/features/notifications/services/notifications.service'
import type { NotificationRecord } from '@/features/notifications/types'
import { NOTIFICATION_STATUS_LABELS } from '@/features/notifications/types'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconBellOutline from '~icons/mdi/bell-outline'

const props = withDefaults(
  defineProps<{
    canManage?: boolean
  }>(),
  { canManage: false },
)

const emit = defineEmits<{
  updated: []
}>()

const { user } = useAuth()

const activeTab = ref<'clinica' | 'notificaciones'>('clinica')

const tabs = [
  {
    id: 'clinica',
    label: 'Clínica',
    description: 'Datos institucionales y contacto.',
    icon: IconHospitalBuilding,
  },
  {
    id: 'notificaciones',
    label: 'Notificaciones',
    description: 'Avisos de reagendamiento.',
    icon: IconBellOutline,
  },
] as const

const hospital = ref<Hospital | null>(null)
const hospitalLoading = ref(false)
const hospitalError = ref('')
const saving = ref(false)
const notice = ref('')
const form = reactive({ name: '', address: '', phone: '', email: '' })

const notifications = ref<NotificationRecord[]>([])
const notificationsLoading = ref(false)
const notificationsError = ref('')

const canEdit = computed(() => props.canManage && Boolean(hospital.value))
const notificationDateFormatter = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function formatDate(value: string): string {
  return notificationDateFormatter.format(new Date(value))
}

function applyHospital(value: Hospital): void {
  hospital.value = value
  form.name = value.name
  form.address = value.address
  form.phone = value.phone ?? ''
  form.email = value.email ?? ''
}

async function loadHospital(): Promise<void> {
  const hospitalId = user.value?.hospitalId
  if (!hospitalId) {
    hospitalError.value = 'Tu usuario no tiene una clínica asignada.'
    return
  }
  hospitalLoading.value = true
  hospitalError.value = ''
  try {
    applyHospital(await hospitalsService.get(hospitalId))
  } catch (exception) {
    hospitalError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo cargar la información de la clínica'
  } finally {
    hospitalLoading.value = false
  }
}

async function loadNotifications(): Promise<void> {
  if (notifications.value.length || notificationsLoading.value) {
    return
  }
  notificationsLoading.value = true
  notificationsError.value = ''
  try {
    const page = await notificationsService.list({ limit: 20 })
    notifications.value = page.items
  } catch (exception) {
    notificationsError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las notificaciones'
  } finally {
    notificationsLoading.value = false
  }
}

onMounted(() => {
  void loadHospital()
})

watch(activeTab, (tab) => {
  if (tab === 'notificaciones') {
    void loadNotifications()
  }
})

async function save(): Promise<void> {
  if (!hospital.value) {
    return
  }
  if (!form.name.trim() || !form.address.trim()) {
    hospitalError.value = 'El nombre y la dirección son obligatorios.'
    return
  }

  saving.value = true
  hospitalError.value = ''
  notice.value = ''
  try {
    const updated = await hospitalsService.update(hospital.value.id, {
      name: form.name.trim(),
      address: form.address.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
    })
    applyHospital(updated)
    notice.value = 'Configuración de la clínica actualizada.'
    emit('updated')
  } catch (exception) {
    hospitalError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo actualizar la clínica'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6 pb-12 max-w-5xl">
    <div>
      <h2 class="text-xl font-bold text-white sm:text-2xl">Configuración de la Clínica</h2>

    </div>

    <div class="md:grid md:grid-cols-[232px_minmax(0,1fr)] md:items-start md:gap-6">
      <nav class="mb-5 flex flex-wrap gap-2 md:mb-0 md:flex-col md:gap-1.5">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          :class="[
            'flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors md:w-full md:items-start md:px-4 md:py-3',
            activeTab === tab.id
              ? 'border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF]'
              : 'border-[#6A5ACD]/15 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white',
          ]"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="mt-0.5 h-5 w-5 shrink-0" />
          <span class="min-w-0">
            <span class="block">{{ tab.label }}</span>
            <span class="mt-0.5 hidden text-xs font-normal text-neutral-400 md:block">
              {{ tab.description }}
            </span>
          </span>
        </button>
      </nav>

      <div class="min-w-0 space-y-6">
    <div v-if="activeTab === 'clinica'" class="bg-neutral-900 p-5 sm:p-8 rounded-3xl shadow-xs border border-[#6A5ACD]/20 space-y-6">
      <h3 class="font-bold text-white text-lg">Información Institucional</h3>

      <div
        v-if="hospitalError"
        class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
        role="alert"
      >
        {{ hospitalError }}
      </div>
      <div
        v-if="notice"
        class="rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-4 py-3 text-sm font-medium text-[#B8A7FF]"
        role="status"
      >
        {{ notice }}
      </div>

      <p v-if="hospitalLoading" class="text-sm text-neutral-400" role="status">
        Cargando información de la clínica…
      </p>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
            Nombre de la Clínica *
          </label>
          <input
            v-model="form.name"
            type="text"
            :disabled="!canEdit"
            maxlength="150"
            class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white disabled:bg-neutral-800 disabled:text-neutral-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
            Código
          </label>
          <input
            :value="hospital?.code ?? '—'"
            type="text"
            disabled
            class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-800 text-neutral-400"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
            Dirección Principal *
          </label>
          <input
            v-model="form.address"
            type="text"
            :disabled="!canEdit"
            maxlength="255"
            class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white disabled:bg-neutral-800 disabled:text-neutral-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
            Teléfono Central
          </label>
          <input
            v-model="form.phone"
            type="tel"
            :disabled="!canEdit"
            maxlength="30"
            class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white disabled:bg-neutral-800 disabled:text-neutral-500"
          />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
            Correo Electrónico Oficial
          </label>
          <input
            v-model="form.email"
            type="email"
            :disabled="!canEdit"
            maxlength="150"
            class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white disabled:bg-neutral-800 disabled:text-neutral-500"
          />
          <p class="text-xs text-neutral-400 mt-1">
            Se usa como remitente base para las notificaciones de reagendamiento.
          </p>
        </div>
      </div>

      <button
        v-if="canEdit"
        type="button"
        :disabled="saving"
        class="w-full rounded-xl bg-[#6A5ACD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7c6dd8] disabled:opacity-50 sm:w-auto"
        @click="save"
      >
        {{ saving ? 'Guardando…' : 'Guardar Configuración' }}
      </button>
    </div>

    <div v-if="activeTab === 'notificaciones'" class="bg-neutral-900 p-5 sm:p-8 rounded-3xl shadow-xs border border-[#6A5ACD]/20 space-y-4">
      <div>
        <h3 class="font-bold text-white text-lg">Notificaciones de reagendamiento</h3>
        <p class="text-sm text-neutral-400">
          Avisos enviados por correo y WhatsApp.
        </p>
      </div>

      <div
        v-if="notificationsError"
        class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
        role="alert"
      >
        {{ notificationsError }}
      </div>

      <p v-if="notificationsLoading" class="text-sm text-neutral-400" role="status">
        Cargando notificaciones…
      </p>

      <div v-else-if="notifications.length === 0" class="text-sm text-neutral-400">
        Aún no se han registrado notificaciones.
      </div>

      <div v-else class="divide-y divide-white/10">
        <div
          v-for="item in notifications"
          :key="item.id"
          class="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
        >
          <div>
            <p class="font-bold text-white">
              {{ item.type }} · {{ item.channel }}
            </p>
            <p class="text-xs text-neutral-400">
              {{ item.recipient }} · {{ item.recipientRole }} · {{ formatDate(item.createdAt) }}
            </p>
            <p v-if="item.errorMessage" class="text-xs text-rose-400 mt-1">
              {{ item.errorMessage }}
            </p>
          </div>
          <span
            :class="[
              'text-xs font-semibold px-2.5 py-1 rounded-full self-start',
              item.status === 'SENT'
                ? 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
                : item.status === 'FAILED'
                  ? 'bg-rose-500/15 text-rose-300'
                  : item.status === 'PENDING'
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-neutral-800 text-neutral-300',
            ]"
          >
            {{ NOTIFICATION_STATUS_LABELS[item.status] ?? item.status }}
          </span>
        </div>
      </div>
    </div>
      </div>
    </div>
  </div>
</template>
