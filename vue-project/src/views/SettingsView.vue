<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import IconAccountCircleOutline from '~icons/mdi/account-circle-outline'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconInformationOutline from '~icons/mdi/information-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconAccountEdit from '~icons/mdi/account-edit'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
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
  <div class="max-w-3xl space-y-5 pb-12">
    <AppPageHeader
      eyebrow="Cuenta"
      title="Configuración"
      description="Datos de acceso y preferencias."
    />

    <section class="space-y-5 rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 shadow-sm sm:p-8">
      <header class="flex items-center justify-between gap-4">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#6A5ACD]/15 text-[#B8A7FF]">
            <IconAccountCircleOutline class="h-7 w-7" />
          </div>
          <div class="min-w-0">
            <h3 class="truncate text-base font-bold text-white sm:text-lg">{{ displayName }}</h3>
            <p class="text-xs text-neutral-400">{{ displayRole }}</p>
          </div>
        </div>
        <RouterLink
          to="/portal/paciente/perfil"
          class="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-3 py-2 text-xs font-semibold text-[#B8A7FF] transition-colors hover:bg-[#6A5ACD]/25 sm:px-4 sm:text-sm"
        >
          <IconAccountEdit class="h-4 w-4" />
          <span class="hidden sm:inline">Editar perfil</span>
          <span class="sm:hidden">Editar</span>
        </RouterLink>
      </header>

      <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconEmailOutline class="h-4 w-4" />
            Correo electrónico
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white break-all">{{ displayEmail }}</dd>
        </div>
        <div class="rounded-2xl bg-neutral-950 p-4">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconHospitalBuilding class="h-4 w-4" />
            Clínica
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white">{{ displayHospital }}</dd>
        </div>
        <div class="rounded-2xl bg-neutral-950 p-4 sm:col-span-2">
          <dt class="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase">
            <IconClockOutline class="h-4 w-4" />
            Último acceso
          </dt>
          <dd class="mt-1 text-sm font-semibold text-white">{{ lastLogin }}</dd>
        </div>
      </dl>
    </section>

    <section class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 shadow-sm sm:p-8">
      <h3 class="flex items-center gap-2 text-sm font-bold text-white">
        <IconInformationOutline class="h-4 w-4 text-[#B8A7FF]" />
        Preferencias
      </h3>
      <p class="mt-2 text-sm text-neutral-400">
        Notificaciones, seguridad y privacidad se gestionan desde la clínica.
      </p>
    </section>
  </div>
</template>
