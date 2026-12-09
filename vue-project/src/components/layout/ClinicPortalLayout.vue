<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ClinicSidebar from '@/components/ClinicSidebar.vue'
import ClinicHeader from '@/components/ClinicHeader.vue'
import ClinicDashboard from '@/views/ClinicDashboard.vue'
import ClinicAgenda from '@/views/ClinicAgenda.vue'
import ClinicAppointments from '@/views/ClinicAppointments.vue'
import ClinicPatients from '@/views/ClinicPatients.vue'
import ClinicWaitingRoom from '@/views/ClinicWaitingRoom.vue'
import ClinicStaff from '@/views/ClinicStaff.vue'
import ClinicReports from '@/views/ClinicReports.vue'
import ClinicSettings from '@/views/ClinicSettings.vue'
import ManageAppointmentModal from '@/components/ManageAppointmentModal.vue'
import NewClinicAppointmentModal from '@/components/NewClinicAppointmentModal.vue'
import RegisterPatientModal from '@/components/RegisterPatientModal.vue'
import { useAuth } from '@/features/auth/composables/useAuth'
import { roleLabel } from '@/features/auth/portal'
import type { Appointment, AppointmentStatus } from '@/features/appointments/types'
import {
  useClinicAppointments,
  type ClinicAppointmentRow,
} from '@/features/clinic/composables/useClinicAppointments'
import { useClinicPatients } from '@/features/clinic/composables/useClinicPatients'
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus'
import type { Patient } from '@/features/patients/types'
import { ApiError } from '@/services/http'

const route = useRoute()
const router = useRouter()
const { user, logout } = useAuth()
const {
  appointments,
  todayAppointments,
  loading,
  error,
  ensureLoaded,
  fetchAppointments,
  fetchDetail,
  addAppointment,
  updateStatus,
  cancel,
  reschedule,
  notifyReschedule,
} = useClinicAppointments()
const {
  patients,
  loading: patientsLoading,
  error: patientsError,
  ensureLoaded: ensurePatientsLoaded,
  addPatient,
  deactivatePatient,
} = useClinicPatients()

const isMobileOpen = ref(false)
const isManageOpen = ref(false)
const isNewAppointmentOpen = ref(false)
const isRegisterPatientOpen = ref(false)
const selectedPatient = ref<Patient | null>(null)
const selectedAppointment = ref<ClinicAppointmentRow | null>(null)
const detailLoading = ref(false)
const actionLoading = ref(false)
const actionError = ref('')
const notice = ref('')
const noticeType = ref<'success' | 'error'>('success')

const sectionRoutes: Record<string, { name: string }> = {
  dashboard: { name: 'clinic-dashboard' },
  agenda: { name: 'clinic-agenda' },
  appointments: { name: 'clinic-appointments' },
  patients: { name: 'clinic-patients' },
  'waiting-room': { name: 'clinic-waiting-room' },
  staff: { name: 'clinic-staff' },
  reports: { name: 'clinic-reports' },
  settings: { name: 'clinic-settings' },
}

const currentSection = computed(() => (route.meta.section as string | undefined) ?? 'dashboard')
const displayName = computed(() => user.value?.username ?? 'Administrador')
const userRole = computed(() => roleLabel(user.value?.role))
const initials = computed(() => (user.value?.username ?? 'AD').slice(0, 2).toUpperCase())
const hospitalName = computed(() => user.value?.hospital?.name ?? 'Institución de salud')
const canManageAppointments = computed(() =>
  ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECEPTIONIST'].includes(
    user.value?.role ?? '',
  ),
)
const canManageStaff = computed(() =>
  ['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(user.value?.role ?? ''),
)

onMounted(() => {
  void ensureLoaded()
  void ensurePatientsLoaded()
})

useRefreshOnFocus(() => fetchAppointments())

function navigate(section: string): void {
  const target = sectionRoutes[section] ?? sectionRoutes.dashboard
  void router.push(target)
  isMobileOpen.value = false
}

function showNotice(message: string, type: 'success' | 'error' = 'success'): void {
  notice.value = message
  noticeType.value = type
  window.setTimeout(() => {
    if (notice.value === message) {
      notice.value = ''
    }
  }, 4000)
}

function openNewAppointment(): void {
  isNewAppointmentOpen.value = true
}

function handleAppointmentCreated(appointment: Appointment): void {
  addAppointment(appointment)
  isNewAppointmentOpen.value = false
  showNotice('Cita creada correctamente.')
}

async function viewAppointment(appointment: ClinicAppointmentRow): Promise<void> {
  selectedAppointment.value = appointment
  isManageOpen.value = true
  detailLoading.value = true
  actionError.value = ''

  try {
    const detail = await fetchDetail(appointment.id)
    if (isManageOpen.value && selectedAppointment.value?.id === detail.id) {
      selectedAppointment.value = detail
    }
  } catch (exception) {
    showNotice(
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo cargar el detalle de la cita',
      'error',
    )
  } finally {
    detailLoading.value = false
  }
}

async function runAction(
  action: () => Promise<ClinicAppointmentRow>,
  successMessage: string,
): Promise<void> {
  actionLoading.value = true
  actionError.value = ''

  try {
    selectedAppointment.value = await action()
    showNotice(successMessage)
  } catch (exception) {
    actionError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo actualizar la cita'
    showNotice(actionError.value, 'error')
  } finally {
    actionLoading.value = false
  }
}

function handleChangeStatus(payload: {
  appointment: ClinicAppointmentRow
  status: AppointmentStatus
}): void {
  void runAction(
    () => updateStatus(payload.appointment.id, payload.status),
    'Estado de la cita actualizado correctamente.',
  )
}

function handleCancelAppointment(payload: {
  appointment: ClinicAppointmentRow
  reason: string
}): void {
  void runAction(
    () => cancel(payload.appointment.id, payload.reason || undefined),
    'Cita cancelada correctamente.',
  )
}

function handleRescheduleAppointment(payload: {
  appointment: ClinicAppointmentRow
  startsAt: string
  endsAt: string
}): void {
  void runAction(
    () => reschedule(payload.appointment.id, payload.startsAt, payload.endsAt),
    'Cita reprogramada correctamente.',
  )
}

function handleRegisterPatient(): void {
  selectedPatient.value = null
  isRegisterPatientOpen.value = true
}

function handleEditPatient(patient: Patient): void {
  selectedPatient.value = patient
  isRegisterPatientOpen.value = true
}

function handlePatientSaved(patient: Patient): void {
  addPatient(patient)
  isRegisterPatientOpen.value = false
  showNotice(
    selectedPatient.value
      ? 'Paciente actualizado correctamente.'
      : 'Paciente registrado correctamente.',
  )
  selectedPatient.value = null
}

async function handleDeactivatePatient(patient: Patient): Promise<void> {
  const confirmed = window.confirm(
    `¿Desactivar a ${patient.firstName} ${patient.lastName}? El paciente dejará de aparecer en el directorio activo.`,
  )
  if (!confirmed) {
    return
  }
  try {
    await deactivatePatient(patient.id)
    showNotice('Paciente desactivado correctamente.')
  } catch (exception) {
    showNotice(
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo desactivar el paciente',
      'error',
    )
  }
}

function handleNotifyReschedule(payload: { appointment: ClinicAppointmentRow }): void {
  void runAction(
    () => notifyReschedule(payload.appointment.id),
    'Se notificó al paciente y al personal sobre el reagendamiento.',
  )
}

async function handleLogout(): Promise<void> {
  await logout()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex font-sans">
    <ClinicSidebar
      :current-view="currentSection"
      :is-mobile-open="isMobileOpen"
      :user="user ?? undefined"
      :hospital-name="hospitalName"
      :role-label="userRole"
      @navigate="navigate"
      @close-mobile="isMobileOpen = false"
    />

    <div class="flex-1 flex flex-col lg:ml-64 min-w-0">
      <ClinicHeader
        :user-name="displayName"
        :user-initials="initials"
        :role-label="userRole"
        :can-create-appointment="canManageAppointments"
        :can-view-notifications="canManageAppointments"
        @toggle-mobile="isMobileOpen = !isMobileOpen"
        @open-new-appointment="openNewAppointment"
        @logout="handleLogout"
      />

      <main class="flex-1 p-4 sm:p-6 lg:p-8">
        <div
          v-if="loading"
          class="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700"
          role="status"
        >
          Cargando citas de la institución…
        </div>
        <div
          v-else-if="error"
          class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {{ error }}
        </div>
        <div
          v-if="notice"
          :class="[
            'mb-4 rounded-xl border px-4 py-3 text-sm font-medium',
            noticeType === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800',
          ]"
          role="status"
        >
          {{ notice }}
        </div>

        <ClinicDashboard
          v-if="currentSection === 'dashboard'"
          :appointments="todayAppointments"
          :can-create="canManageAppointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicAgenda
          v-else-if="currentSection === 'agenda'"
          :appointments="appointments"
          :can-create="canManageAppointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicAppointments
          v-else-if="currentSection === 'appointments'"
          :appointments="appointments"
          :loading="loading"
          :can-create="canManageAppointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicPatients
          v-else-if="currentSection === 'patients'"
          :patients="patients"
          :loading="patientsLoading"
          :error="patientsError"
          :can-register="canManageAppointments"
          :can-manage="canManageAppointments"
          @register-patient="handleRegisterPatient"
          @edit-patient="handleEditPatient"
          @deactivate-patient="handleDeactivatePatient"
        />
        <ClinicWaitingRoom
          v-else-if="currentSection === 'waiting-room'"
          :appointments="todayAppointments"
          :can-manage="canManageAppointments"
          @change-status="handleChangeStatus"
        />
        <ClinicStaff
          v-else-if="currentSection === 'staff'"
          :can-manage="canManageStaff"
        />
        <ClinicReports v-else-if="currentSection === 'reports'" />
        <ClinicSettings
          v-else-if="currentSection === 'settings'"
          :can-manage="canManageStaff"
          @updated="showNotice('Configuración de la clínica actualizada.')"
        />
      </main>
    </div>

    <ManageAppointmentModal
      :open="isManageOpen"
      :appointment="selectedAppointment"
      :role="user?.role ?? null"
      :busy="actionLoading"
      :detail-loading="detailLoading"
      :action-error="actionError"
      @close="isManageOpen = false"
      @change-status="handleChangeStatus"
      @cancel="handleCancelAppointment"
      @reschedule="handleRescheduleAppointment"
      @notify-reschedule="handleNotifyReschedule"
    />

    <NewClinicAppointmentModal
      :open="isNewAppointmentOpen"
      @close="isNewAppointmentOpen = false"
      @created="handleAppointmentCreated"
    />

    <RegisterPatientModal
      :open="isRegisterPatientOpen"
      :patient="selectedPatient"
      @close="isRegisterPatientOpen = false"
      @saved="handlePatientSaved"
    />
  </div>
</template>
