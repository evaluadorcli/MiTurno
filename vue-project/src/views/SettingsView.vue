<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import IconAccountCircleOutline from '~icons/mdi/account-circle-outline'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconShieldAccountOutline from '~icons/mdi/shield-account-outline'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconInformationOutline from '~icons/mdi/information-outline'
import { useAuth } from '@/features/auth/composables/useAuth'
import { roleLabel } from '@/features/auth/portal'

const { user } = useAuth()

const displayName = computed(() => user.value?.username ?? 'Paciente')
const displayEmail = computed(() => user.value?.email ?? 'Sin correo registrado')
const displayRole = computed(() => roleLabel(user.value?.role))
const displayHospital = computed(() => user.value?.hospital?.name ?? 'Sin clínica asignada')
const lastLogin = computed(() => {
  const value = user.value?.lastLoginAt
  if (!value) {
    return 'No disponible'
  }
  return new Intl.DateTimeFormat('es-NI', {
    timeZone: 'America/Managua',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
})
</script>

<template>
  <div class="space-y-6 pb-12 max-w-4xl">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">Configuración de la Cuenta</h2>
      <p class="text-sm text-gray-500">
        Información real de tu cuenta. Las preferencias de notificaciones y seguridad se gestionan
        desde la clínica.
      </p>
    </div>

    <div class="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-5">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <IconAccountCircleOutline class="h-7 w-7" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-gray-900">{{ displayName }}</h3>
          <p class="text-xs text-gray-500">{{ displayRole }}</p>
        </div>
      </div>

      <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="rounded-2xl bg-gray-50 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase">
            <IconEmailOutline class="h-4 w-4" />
            Correo electrónico
          </dt>
          <dd class="mt-1 text-sm font-semibold text-gray-900 break-all">{{ displayEmail }}</dd>
        </div>
        <div class="rounded-2xl bg-gray-50 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase">
            <IconShieldAccountOutline class="h-4 w-4" />
            Rol de acceso
          </dt>
          <dd class="mt-1 text-sm font-semibold text-gray-900">{{ displayRole }}</dd>
        </div>
        <div class="rounded-2xl bg-gray-50 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase">
            <IconHospitalBuilding class="h-4 w-4" />
            Clínica
          </dt>
          <dd class="mt-1 text-sm font-semibold text-gray-900">{{ displayHospital }}</dd>
        </div>
        <div class="rounded-2xl bg-gray-50 p-4">
          <dt class="text-xs font-semibold text-gray-500 uppercase">Último acceso</dt>
          <dd class="mt-1 text-sm font-semibold text-gray-900">{{ lastLogin }}</dd>
        </div>
      </dl>

      <div class="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
        <IconInformationOutline class="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <p class="text-sm text-blue-800">
          Las preferencias de notificaciones, seguridad y privacidad todavía no se administran
          desde este portal. Para actualizar tus datos personales, visita tu perfil.
        </p>
      </div>

      <RouterLink
        to="/portal/paciente/perfil"
        class="inline-flex items-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 transition-colors"
      >
        Ir a mi perfil
      </RouterLink>
    </div>
  </div>
</template>
