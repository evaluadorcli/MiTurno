<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ApiError } from '@/services/http'
import { useAuth } from '@/features/auth/composables/useAuth'
import { hospitalsService } from '@/features/hospitals/services/hospitals.service'
import type { Hospital } from '@/features/hospitals/types'
import { specialtiesService } from '@/features/specialties/services/specialties.service'
import type { Specialty } from '@/features/specialties/types'
import { notificationsService } from '@/features/notifications/services/notifications.service'
import type { NotificationRecord } from '@/features/notifications/types'
import { NOTIFICATION_STATUS_LABELS } from '@/features/notifications/types'
import ClinicScheduleSettings from '@/features/schedules/components/ClinicScheduleSettings.vue'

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

const activeTab = ref<'clinica' | 'especialidades' | 'horarios' | 'notificaciones'>(
  'clinica',
)

const tabs = [
  { id: 'clinica', label: 'Clínica' },
  { id: 'especialidades', label: 'Especialidades' },
  { id: 'horarios', label: 'Horarios' },
  { id: 'notificaciones', label: 'Notificaciones' },
] as const

const hospital = ref<Hospital | null>(null)
const hospitalLoading = ref(false)
const hospitalError = ref('')
const saving = ref(false)
const notice = ref('')
const form = reactive({ name: '', address: '', phone: '', email: '' })

const specialties = ref<Specialty[]>([])
const specialtiesLoading = ref(false)
const specialtiesError = ref('')

const notifications = ref<NotificationRecord[]>([])
const notificationsLoading = ref(false)
const notificationsError = ref('')

const canEdit = computed(() => props.canManage && Boolean(hospital.value))
const hospitalId = computed(
  () => hospital.value?.id ?? user.value?.hospitalId ?? null,
)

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

async function loadSpecialties(): Promise<void> {
  if (specialties.value.length || specialtiesLoading.value) {
    return
  }
  specialtiesLoading.value = true
  specialtiesError.value = ''
  try {
    specialties.value = await specialtiesService.list({
      hospitalId: hospitalId.value ?? undefined,
    })
  } catch (exception) {
    specialtiesError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las especialidades'
  } finally {
    specialtiesLoading.value = false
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
  if (tab === 'especialidades') {
    void loadSpecialties()
  }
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

    <div class="flex space-x-2 border-b border-[#6A5ACD]/25 overflow-x-auto pb-px">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        :class="[
          'px-4 py-2.5 font-semibold text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer',
          activeTab === tab.id
            ? 'border-[#6A5ACD] text-[#B8A7FF]'
            : 'border-transparent text-neutral-400 hover:text-white',
        ]"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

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

    <div v-if="activeTab === 'especialidades'" class="bg-neutral-900 p-5 sm:p-8 rounded-3xl shadow-xs border border-[#6A5ACD]/20 space-y-6">
      <h3 class="font-bold text-white text-lg">Especialidades Médicas</h3>

      <div
        v-if="specialtiesError"
        class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
        role="alert"
      >
        {{ specialtiesError }}
      </div>

      <p v-if="specialtiesLoading" class="text-sm text-neutral-400" role="status">
        Cargando especialidades…
      </p>

      <div v-else-if="specialties.length === 0" class="text-sm text-neutral-400">
        No hay especialidades registradas.
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          v-for="specialty in specialties"
          :key="specialty.id"
          class="p-4 bg-neutral-950 rounded-2xl flex items-center justify-between"
        >
          <div>
            <p class="font-bold text-white">{{ specialty.name }}</p>
            <p class="text-xs text-neutral-400">
              {{ specialty.professionalCount }} médicos asignados
            </p>
          </div>
          <span
            :class="[
              'text-xs font-semibold px-2.5 py-1 rounded-full',
              specialty.isActive
                ? 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
                : 'bg-neutral-800 text-neutral-300',
            ]"
          >
            {{ specialty.isActive ? 'Activa' : 'Inactiva' }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'horarios'">
      <ClinicScheduleSettings :can-manage="props.canManage" :hospital-id="hospitalId" />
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
</template>
