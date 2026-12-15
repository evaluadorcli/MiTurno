<script setup lang="ts">
import { computed } from 'vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import type { AppointmentStatus } from '@/features/appointments/types'
import {
  PRIMARY_TRANSITION,
  SECONDARY_TRANSITION,
  transitionLabel,
} from '@/features/appointments/utils/appointment-status'
import type { ClinicAppointmentRow } from '@/features/clinic/composables/useClinicAppointments'
import IconAccountClock from '~icons/mdi/account-clock'
import IconAccountCheck from '~icons/mdi/account-check'
import IconCalendarToday from '~icons/mdi/calendar-today'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconSeatOutline from '~icons/mdi/seat-outline'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconTimerAlert from '~icons/mdi/timer-alert'

const props = withDefaults(
  defineProps<{
    appointments: ClinicAppointmentRow[]
    canManage?: boolean
  }>(),
  { canManage: true },
)

const emit = defineEmits<{
  'change-status': [payload: { appointment: ClinicAppointmentRow; status: AppointmentStatus }]
}>()

const pending = computed(() =>
  props.appointments.filter((appointment) =>
    ['PENDING', 'SCHEDULED'].includes(appointment.statusCode),
  ),
)

const waiting = computed(() =>
  props.appointments.filter((appointment) => appointment.statusCode === 'CONFIRMED'),
)

const inProgress = computed(() =>
  props.appointments.filter((appointment) => appointment.statusCode === 'IN_PROGRESS'),
)

const closed = computed(() =>
  props.appointments.filter((appointment) =>
    ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.statusCode),
  ),
)

const stages = computed(() => [
  {
    key: 'pending',
    title: 'Por llegar',
    description: 'Pacientes con cita hoy que aún no confirman su llegada.',
    items: pending.value,
    icon: IconAccountClock,
    tone: 'text-amber-400',
    empty: 'No hay pacientes pendientes de llegada.',
  },
  {
    key: 'waiting',
    title: 'En espera',
    description: 'Llegada confirmada. Ordena la atención según el tiempo de espera.',
    items: waiting.value,
    icon: IconSeatOutline,
    tone: 'text-sky-400',
    empty: 'Nadie está esperando en este momento.',
  },
  {
    key: 'in-progress',
    title: 'En consulta',
    description: 'Consultas que están siendo atendidas por el profesional.',
    items: inProgress.value,
    icon: IconStethoscope,
    tone: 'text-violet-300',
    empty: 'No hay consultas en curso.',
  },
])

function waitMinutes(appointment: ClinicAppointmentRow): number {
  const diff = Date.now() - new Date(appointment.startsAt).getTime()
  return Math.max(0, Math.round(diff / 60000))
}

function isDelayed(appointment: ClinicAppointmentRow): boolean {
  return (
    appointment.statusCode === 'CONFIRMED' &&
    waitMinutes(appointment) > 30
  )
}

function primaryAction(appointment: ClinicAppointmentRow): AppointmentStatus | null {
  const preferred = PRIMARY_TRANSITION[appointment.statusCode]
  if (!preferred || !appointment.allowedTransitions.includes(preferred)) {
    return null
  }
  return preferred
}

function secondaryAction(appointment: ClinicAppointmentRow): AppointmentStatus | null {
  if (appointment.statusCode === 'PENDING') {
    return null
  }
  const preferred = SECONDARY_TRANSITION[appointment.statusCode]
  if (!preferred || !appointment.allowedTransitions.includes(preferred)) {
    return null
  }
  return preferred
}

function changeStatus(appointment: ClinicAppointmentRow, status: AppointmentStatus): void {
  emit('change-status', { appointment, status })
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader
      eyebrow="Recepción"
      title="Sala de espera"
      description="Confirma llegadas y da seguimiento a las consultas del día."
    />

    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="app-card p-4">
        <div class="flex items-center justify-between text-neutral-400">
          <span class="text-xs font-semibold uppercase tracking-wide">Citas de hoy</span>
          <IconCalendarToday class="h-5 w-5" />
        </div>
        <p class="mt-2 text-2xl font-black text-white">{{ appointments.length }}</p>
      </div>
      <div class="app-card p-4">
        <div class="flex items-center justify-between text-neutral-400">
          <span class="text-xs font-semibold uppercase tracking-wide">Por llegar</span>
          <IconAccountClock class="h-5 w-5 text-amber-400" />
        </div>
        <p class="mt-2 text-2xl font-black text-amber-400">{{ pending.length }}</p>
      </div>
      <div class="app-card p-4">
        <div class="flex items-center justify-between text-neutral-400">
          <span class="text-xs font-semibold uppercase tracking-wide">En espera</span>
          <IconSeatOutline class="h-5 w-5 text-sky-500" />
        </div>
        <p class="mt-2 text-2xl font-black text-sky-400">{{ waiting.length }}</p>
      </div>
      <div class="app-card p-4">
        <div class="flex items-center justify-between text-neutral-400">
          <span class="text-xs font-semibold uppercase tracking-wide">En consulta</span>
          <IconStethoscope class="h-5 w-5 text-violet-400" />
        </div>
        <p class="mt-2 text-2xl font-black text-violet-300">{{ inProgress.length }}</p>
      </div>
    </section>

    <AppEmptyState
      v-if="appointments.length === 0"
      title="No hay citas programadas para hoy"
      description="Aparecerán aquí cuando la agenda del día tenga citas."
      :icon="IconCalendarToday"
    />

    <template v-else>
      <section v-for="stage in stages" :key="stage.key" class="space-y-3">
        <div class="flex items-start gap-2">
          <component :is="stage.icon" class="mt-0.5 h-5 w-5" :class="stage.tone" />
          <div>
            <h2 class="text-lg font-bold text-white">
              {{ stage.title }}
              <span class="ml-1 text-sm font-semibold text-neutral-500">
                {{ stage.items.length }}
              </span>
            </h2>
            <p class="text-sm text-neutral-400">{{ stage.description }}</p>
          </div>
        </div>

        <p
          v-if="stage.items.length === 0"
          class="rounded-xl border border-dashed border-[#6A5ACD]/20 bg-neutral-900 px-4 py-5 text-sm text-neutral-400"
        >
          {{ stage.empty }}
        </p>

        <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="appointment in stage.items"
            :key="appointment.id"
            class="app-card flex flex-col p-4"
            :class="{ 'ring-2 ring-rose-400/60': isDelayed(appointment) }"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 class="truncate text-base font-bold text-white">
                  {{ appointment.patientName }}
                </h3>
                <p class="mt-0.5 text-xs text-neutral-400">
                  {{ appointment.time }} · {{ appointment.specialty }}
                </p>
              </div>
              <AppStatusBadge :status="appointment.statusCode" clinic size="sm" />
            </div>

            <div class="mt-3 rounded-xl bg-neutral-950 p-3 text-xs">
              <p class="font-semibold text-white">{{ appointment.doctor }}</p>
              <p class="mt-0.5 text-neutral-400">{{ appointment.clinic }}</p>
            </div>

            <div class="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold"
                :class="
                  isDelayed(appointment)
                    ? 'bg-rose-500/10 text-rose-300'
                    : 'bg-neutral-900 text-neutral-300'
                "
              >
                <IconTimerAlert v-if="isDelayed(appointment)" class="h-3.5 w-3.5" />
                <IconClockOutline v-else class="h-3.5 w-3.5" />
                {{ appointment.statusCode === 'IN_PROGRESS' ? 'En consulta' : 'Espera' }}:
                {{ waitMinutes(appointment) }} min
              </span>
              <span
                v-if="isDelayed(appointment)"
                class="rounded-full bg-rose-500/10 px-2.5 py-1 font-semibold text-rose-300"
              >
                Espera alta
              </span>
            </div>

            <div v-if="canManage" class="mt-auto flex flex-wrap gap-2 pt-4">
              <button
                v-if="primaryAction(appointment)"
                type="button"
                class="app-btn-primary flex-1"
                @click="changeStatus(appointment, primaryAction(appointment)!)"
              >
                <IconAccountCheck class="h-4 w-4" />
                {{ transitionLabel(appointment.statusCode, primaryAction(appointment)!) }}
              </button>
              <button
                v-if="secondaryAction(appointment)"
                type="button"
                class="app-btn-secondary"
                @click="changeStatus(appointment, secondaryAction(appointment)!)"
              >
                {{ transitionLabel(appointment.statusCode, secondaryAction(appointment)!) }}
              </button>
            </div>
            <p v-else class="mt-auto pt-4 text-xs text-neutral-400">
              No tienes permisos para cambiar el estado.
            </p>
          </article>
        </div>
      </section>

      <section v-if="closed.length" class="space-y-3">
        <h2 class="text-lg font-bold text-white">Finalizadas hoy</h2>
        <div class="app-card divide-y divide-white/10">
          <div
            v-for="appointment in closed"
            :key="appointment.id"
            class="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-white">
                {{ appointment.patientName }}
              </p>
              <p class="text-xs text-neutral-400">
                {{ appointment.time }} · {{ appointment.doctor }} · {{ appointment.specialty }}
              </p>
            </div>
            <AppStatusBadge :status="appointment.statusCode" clinic size="sm" />
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
