<script setup>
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
import { useAuth } from '@/features/auth/composables/useAuth'
import { roleLabel } from '@/features/auth/portal'
import { useClinicAppointments } from '@/features/clinic/composables/useClinicAppointments'

const route = useRoute()
const router = useRouter()
const { user, logout } = useAuth()
const { appointments, todayAppointments, loading, error, ensureLoaded } =
  useClinicAppointments()

const isMobileOpen = ref(false)
const isManageOpen = ref(false)
const selectedAppointment = ref(null)
const notice = ref('')

const sectionRoutes = {
  dashboard: { name: 'clinic-dashboard' },
  agenda: { name: 'clinic-agenda' },
  appointments: { name: 'clinic-appointments' },
  patients: { name: 'clinic-patients' },
  'waiting-room': { name: 'clinic-waiting-room' },
  staff: { name: 'clinic-staff' },
  reports: { name: 'clinic-reports' },
  settings: { name: 'clinic-settings' },
}

const currentSection = computed(() => route.meta.section ?? 'dashboard')
const displayName = computed(() => user.value?.username ?? 'Administrador')
const userRole = computed(() => roleLabel(user.value?.role))
const initials = computed(() => (user.value?.username ?? 'AD').slice(0, 2).toUpperCase())
const hospitalName = computed(() => user.value?.hospital?.name ?? 'Institución de salud')

onMounted(() => {
  void ensureLoaded()
})

function navigate(section) {
  const target = sectionRoutes[section] ?? sectionRoutes.dashboard
  router.push(target)
  isMobileOpen.value = false
}

function showNotice(message) {
  notice.value = message
  window.setTimeout(() => {
    if (notice.value === message) {
      notice.value = ''
    }
  }, 4000)
}

function openNewAppointment() {
  showNotice('La creación de citas desde el portal estará disponible próximamente.')
}

function viewAppointment(appointment) {
  selectedAppointment.value = appointment
  isManageOpen.value = true
}

function handleChangeStatus() {
  isManageOpen.value = false
  showNotice('La actualización de estados se habilitará cuando la API de gestión esté disponible.')
}

function handleCancelAppointment() {
  isManageOpen.value = false
  showNotice('La cancelación desde el portal se habilitará cuando la API de gestión esté disponible.')
}

function handleRegisterPatient() {
  showNotice('El registro de pacientes desde el portal estará disponible próximamente.')
}

async function handleLogout() {
  await logout()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex font-sans">
    <ClinicSidebar
      :current-view="currentSection"
      :is-mobile-open="isMobileOpen"
      :user="user"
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
          class="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          role="status"
        >
          {{ notice }}
        </div>

        <ClinicDashboard
          v-if="currentSection === 'dashboard'"
          :appointments="todayAppointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicAgenda
          v-else-if="currentSection === 'agenda'"
          :appointments="appointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicAppointments
          v-else-if="currentSection === 'appointments'"
          :appointments="appointments"
          @view-appointment="viewAppointment"
          @new-appointment="openNewAppointment"
        />
        <ClinicPatients
          v-else-if="currentSection === 'patients'"
          @register-patient="handleRegisterPatient"
        />
        <ClinicWaitingRoom v-else-if="currentSection === 'waiting-room'" />
        <ClinicStaff v-else-if="currentSection === 'staff'" />
        <ClinicReports v-else-if="currentSection === 'reports'" />
        <ClinicSettings v-else-if="currentSection === 'settings'" />
      </main>
    </div>

    <ManageAppointmentModal
      :is-open="isManageOpen"
      :appointment="selectedAppointment"
      @close="isManageOpen = false"
      @change-status="handleChangeStatus"
      @cancel-appointment="handleCancelAppointment"
    />
  </div>
</template>
