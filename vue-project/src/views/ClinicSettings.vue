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
      <h2 class="text-2xl font-bold text-gray-900">Configuración del Sistema Clínico</h2>
      <p class="text-sm text-gray-500">
        Parámetros generales de la clínica, especialidades y notificaciones enviadas.
      </p>
    </div>

    <div class="flex space-x-2 border-b border-gray-200 overflow-x-auto pb-px">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        :class="[
          'px-4 py-2.5 font-semibold text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer',
          activeTab === tab.id
            ? 'border-blue-600 text-blue-600'
            : 'border-transparent text-gray-500 hover:text-gray-900',
        ]"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="activeTab === 'clinica'" class="bg-white p-8 rounded-3xl shadow-xs border border-gray-100 space-y-6">
      <h3 class="font-bold text-gray-900 text-lg">Información Institucional</h3>

      <div
        v-if="hospitalError"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        role="alert"
      >
        {{ hospitalError }}
      </div>
      <div
        v-if="notice"
        class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        role="status"
      >
        {{ notice }}
      </div>

      <p v-if="hospitalLoading" class="text-sm text-gray-500" role="status">
        Cargando información de la clínica…
      </p>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Nombre de la Clínica *
          </label>
          <input
            v-model="form.name"
            type="text"
            :disabled="!canEdit"
            maxlength="150"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Código
          </label>
          <input
            :value="hospital?.code ?? '—'"
            type="text"
            disabled
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-gray-100"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Dirección Principal *
          </label>
          <input
            v-model="form.address"
            type="text"
            :disabled="!canEdit"
            maxlength="255"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Teléfono Central
          </label>
          <input
            v-model="form.phone"
            type="tel"
            :disabled="!canEdit"
            maxlength="30"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 disabled:bg-gray-100"
          />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
            Correo Electrónico Oficial
          </label>
          <input
            v-model="form.email"
            type="email"
            :disabled="!canEdit"
            maxlength="150"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 disabled:bg-gray-100"
          />
          <p class="text-xs text-gray-500 mt-1">
            Se usa como remitente base para las notificaciones de reagendamiento.
          </p>
        </div>
      </div>

      <button
        v-if="canEdit"
        type="button"
        :disabled="saving"
        class="bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-blue-700 disabled:bg-blue-300"
        @click="save"
      >
        {{ saving ? 'Guardando…' : 'Guardar Configuración' }}
      </button>
    </div>

    <div v-if="activeTab === 'especialidades'" class="bg-white p-8 rounded-3xl shadow-xs border border-gray-100 space-y-6">
      <h3 class="font-bold text-gray-900 text-lg">Especialidades Médicas</h3>

      <div
        v-if="specialtiesError"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        role="alert"
      >
        {{ specialtiesError }}
      </div>

      <p v-if="specialtiesLoading" class="text-sm text-gray-500" role="status">
        Cargando especialidades…
      </p>

      <div v-else-if="specialties.length === 0" class="text-sm text-gray-500">
        No hay especialidades registradas.
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          v-for="specialty in specialties"
          :key="specialty.id"
          class="p-4 bg-gray-50 rounded-2xl flex items-center justify-between"
        >
          <div>
            <p class="font-bold text-gray-900">{{ specialty.name }}</p>
            <p class="text-xs text-gray-500">
              {{ specialty.professionalCount }} médicos asignados
            </p>
          </div>
          <span
            :class="[
              'text-xs font-semibold px-2.5 py-1 rounded-full',
              specialty.isActive
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-gray-200 text-gray-600',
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

    <div v-if="activeTab === 'notificaciones'" class="bg-white p-8 rounded-3xl shadow-xs border border-gray-100 space-y-4">
      <div>
        <h3 class="font-bold text-gray-900 text-lg">Notificaciones de reagendamiento</h3>
        <p class="text-sm text-gray-500">
          Registro de los avisos enviados por correo y WhatsApp. Sin credenciales
          configuradas, los envíos quedan como omitidos en lugar de simularse.
        </p>
      </div>

      <div
        v-if="notificationsError"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        role="alert"
      >
        {{ notificationsError }}
      </div>

      <p v-if="notificationsLoading" class="text-sm text-gray-500" role="status">
        Cargando notificaciones…
      </p>

      <div v-else-if="notifications.length === 0" class="text-sm text-gray-500">
        Aún no se han registrado notificaciones.
      </div>

      <div v-else class="divide-y divide-gray-100">
        <div
          v-for="item in notifications"
          :key="item.id"
          class="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
        >
          <div>
            <p class="font-bold text-gray-900">
              {{ item.type }} · {{ item.channel }}
            </p>
            <p class="text-xs text-gray-500">
              {{ item.recipient }} · {{ item.recipientRole }} · {{ formatDate(item.createdAt) }}
            </p>
            <p v-if="item.errorMessage" class="text-xs text-red-600 mt-1">
              {{ item.errorMessage }}
            </p>
          </div>
          <span
            :class="[
              'text-xs font-semibold px-2.5 py-1 rounded-full self-start',
              item.status === 'SENT'
                ? 'bg-emerald-100 text-emerald-700'
                : item.status === 'FAILED'
                  ? 'bg-red-100 text-red-700'
                  : item.status === 'PENDING'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-gray-200 text-gray-600',
            ]"
          >
            {{ NOTIFICATION_STATUS_LABELS[item.status] ?? item.status }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
