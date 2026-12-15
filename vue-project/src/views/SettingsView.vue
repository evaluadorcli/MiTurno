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
      <h2 class="text-xl font-bold text-white sm:text-2xl">Configuración de la Cuenta</h2>
    </div>

    <div class="bg-neutral-900 p-5 sm:p-8 rounded-3xl shadow-sm border border-[#6A5ACD]/20 space-y-4 sm:space-y-5">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-[#6A5ACD]/15 text-[#B8A7FF] flex items-center justify-center">
          <IconAccountCircleOutline class="h-7 w-7" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-white">{{ displayName }}</h3>
          <p class="text-xs text-neutral-400">{{ displayRole }}</p>
        </div>
      </div>

      <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconEmailOutline class="h-4 w-4" />
            Correo electrónico
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white break-all">{{ displayEmail }}</dd>
        </div>
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconShieldAccountOutline class="h-4 w-4" />
            Rol de acceso
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white">{{ displayRole }}</dd>
        </div>
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconHospitalBuilding class="h-4 w-4" />
            Clínica
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white">{{ displayHospital }}</dd>
        </div>
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="text-xs font-semibold text-neutral-400 uppercase">Último acceso</dt>
          <dd class="mt-1 text-sm font-semibold text-white">{{ lastLogin }}</dd>
        </div>
      </dl>

      <div class="flex items-start gap-3 rounded-2xl border border-[#6A5ACD]/20 bg-[#6A5ACD]/15 p-4">
        <IconInformationOutline class="h-5 w-5 text-[#B8A7FF] shrink-0 mt-0.5" />
        <p class="text-sm text-[#B8A7FF]">
          Notificaciones, seguridad y privacidad se gestionan desde la clínica.
        </p>
      </div>

      <RouterLink
        to="/portal/paciente/perfil"
        class="inline-flex w-full items-center justify-center rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
      >
        Ir a mi perfil
      </RouterLink>
    </div>
  </div>
</template>
