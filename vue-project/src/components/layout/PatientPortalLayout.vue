<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DashboardSidebar from '@/components/DashboardSidebar.vue'
import DashboardHeader from '@/components/DashboardHeader.vue'
import PatientDashboard from '@/views/PatientDashboard.vue'
import AppointmentsView from '@/views/AppointmentsView.vue'
import BookAppointmentView from '@/views/BookAppointmentView.vue'
import HistoryView from '@/views/HistoryView.vue'
import ProfileView from '@/views/ProfileView.vue'
import SettingsView from '@/views/SettingsView.vue'
import { useAuth } from '@/features/auth/composables/useAuth'
import { roleLabel } from '@/features/auth/portal'
import { useMyAppointments } from '@/features/appointments/composables/useMyAppointments'
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus'

const route = useRoute()
const router = useRouter()
const { user, logout } = useAuth()
const { reset, fetchAppointments } = useMyAppointments()

const isMobileOpen = ref(false)

useRefreshOnFocus(() => fetchAppointments())

const sectionRoutes: Record<string, { name: string }> = {
  dashboard: { name: 'patient-dashboard' },
  appointments: { name: 'patient-appointments' },
  'book-appointment': { name: 'patient-book-appointment' },
  history: { name: 'patient-history' },
  profile: { name: 'patient-profile' },
  settings: { name: 'patient-settings' },
}

const currentSection = computed(() => (route.meta.section as string | undefined) ?? 'dashboard')
const displayName = computed(() => user.value?.username ?? 'Paciente')
const userRole = computed(() => roleLabel(user.value?.role))
const initials = computed(() => (user.value?.username ?? 'PA').slice(0, 2).toUpperCase())

function navigate(section: string): void {
  const target = sectionRoutes[section] ?? sectionRoutes.dashboard
  void router.push(target)
  isMobileOpen.value = false
}

async function handleLogout(): Promise<void> {
  await logout()
  reset()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <div class="flex min-h-screen bg-neutral-950 font-sans">
    <DashboardSidebar
      :current-view="currentSection"
      :is-mobile-open="isMobileOpen"
      :user="user ?? undefined"
      @navigate="navigate"
      @close-mobile="isMobileOpen = false"
    />

    <div class="flex-1 flex flex-col lg:ml-64 min-w-0">
      <DashboardHeader
        :user-name="displayName"
        :user-initials="initials"
        :role-label="userRole"
        @toggle-mobile="isMobileOpen = !isMobileOpen"
        @navigate="navigate"
        @logout="handleLogout"
      />

      <main class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
        <PatientDashboard v-if="currentSection === 'dashboard'" />
        <AppointmentsView v-else-if="currentSection === 'appointments'" />
        <BookAppointmentView v-else-if="currentSection === 'book-appointment'" />
        <HistoryView v-else-if="currentSection === 'history'" />
        <ProfileView v-else-if="currentSection === 'profile'" />
        <SettingsView v-else-if="currentSection === 'settings'" />
      </main>
    </div>
  </div>
</template>
