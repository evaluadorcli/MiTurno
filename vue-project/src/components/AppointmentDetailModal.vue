<script setup lang="ts">
import { computed } from 'vue'
import AppDrawer from '@/components/ui/AppDrawer.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
import AppTimeline from '@/components/ui/AppTimeline.vue'
import type { Appointment } from '@/features/appointments/types'
import {
  formatAppointmentDate,
  formatAppointmentTime,
  toAppointmentView,
} from '@/features/appointments/utils/appointment-format'
import IconCalendarOutline from '~icons/mdi/calendar-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'
import IconStethoscope from '~icons/mdi/stethoscope'

const props = withDefaults(
  defineProps<{
    open: boolean
    appointment: Appointment | null
  }>(),
  { appointment: null },
)

const emit = defineEmits<{ close: [] }>()

const view = computed(() =>
  props.appointment ? toAppointmentView(props.appointment) : null,
)
</script>

<template>
  <AppDrawer
    :open="open"
    title="Detalle de la cita"
    description="Información completa y actividad registrada."
    @close="emit('close')"
  >
    <div v-if="appointment && view" class="space-y-6">
      <section class="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
        <div class="flex items-start gap-3">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
            <IconStethoscope class="h-6 w-6" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-lg font-bold text-slate-900">{{ view.specialty }}</h3>
              <AppStatusBadge :status="appointment.status" size="sm" />
            </div>
            <p class="mt-0.5 text-sm font-medium text-emerald-800">{{ view.doctor }}</p>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <IconCalendarOutline class="h-4 w-4" />
            Fecha
          </p>
          <p class="mt-1 text-sm font-semibold text-slate-900">
            {{ formatAppointmentDate(appointment.startsAt) }}
          </p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <IconClockOutline class="h-4 w-4" />
            Hora
          </p>
          <p class="mt-1 text-sm font-semibold text-slate-900">
            {{ formatAppointmentTime(appointment.startsAt) }}
          </p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3 sm:col-span-2">
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <IconMapMarkerOutline class="h-4 w-4" />
            Clínica
          </p>
          <p class="mt-1 text-sm font-semibold text-slate-900">{{ view.clinic }}</p>
        </div>
      </section>

      <section v-if="appointment.reason" class="rounded-xl border border-slate-200 p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Motivo de la consulta
        </p>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">{{ appointment.reason }}</p>
      </section>

      <section
        v-if="appointment.cancellationReason"
        class="rounded-xl border border-rose-200 bg-rose-50 p-4"
      >
        <p class="text-xs font-semibold uppercase tracking-wide text-rose-600">
          Motivo de cancelación
        </p>
        <p class="mt-1 text-sm leading-relaxed text-rose-800">
          {{ appointment.cancellationReason }}
        </p>
      </section>

      <section>
        <h3 class="mb-3 text-sm font-bold text-slate-900">Actividad de la cita</h3>
        <AppTimeline :entries="appointment.history ?? []" />
      </section>
    </div>

    <template #footer>
      <button type="button" class="app-btn-secondary" @click="emit('close')">
        Cerrar
      </button>
    </template>
  </AppDrawer>
</template>
