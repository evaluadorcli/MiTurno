<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppointmentCard from '@/components/AppointmentCard.vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconCalendarBlankOutline from '~icons/mdi/calendar-blank-outline'
import IconCalendarPlus from '~icons/mdi/calendar-plus'
import CancelAppointmentModal from '@/features/appointments/components/CancelAppointmentModal.vue'
import RescheduleAppointmentModal from '@/features/appointments/components/RescheduleAppointmentModal.vue'
import { useMyAppointments } from '@/features/appointments/composables/useMyAppointments'
import type { Appointment } from '@/features/appointments/types'
import {
  toAppointmentView,
  type AppointmentView,
} from '@/features/appointments/utils/appointment-format'

const {
  items,
  upcoming,
  loading,
  error,
  ensureLoaded,
  loadOne,
  cancel,
  reschedule,
  notifyReschedule,
} = useMyAppointments()

const selected = ref<Appointment | null>(null)
const detailOpen = ref(false)
const rescheduleOpen = ref(false)
const cancelOpen = ref(false)
const submitting = ref(false)
const actionError = ref('')
const notice = ref('')

onMounted(() => {
  void ensureLoaded()
})

const upcomingViews = computed(() => upcoming.value.map(toAppointmentView))

function findAppointment(id: string): Appointment | undefined {
  return items.value.find((appointment) => appointment.id === id)
}

async function openDetails(view: AppointmentView): Promise<void> {
  const appointment = findAppointment(view.id)
  if (!appointment) {
    return
  }
  selected.value = appointment
  detailOpen.value = true
  try {
    selected.value = await loadOne(view.id)
  } catch {
    actionError.value = 'No se pudo cargar el detalle de la cita'
  }
}

function openReschedule(view: AppointmentView): void {
  const appointment = findAppointment(view.id)
  if (!appointment) {
    return
  }
  selected.value = appointment
  actionError.value = ''
  rescheduleOpen.value = true
}

function openCancel(view: AppointmentView): void {
  const appointment = findAppointment(view.id)
  if (!appointment) {
    return
  }
  selected.value = appointment
  actionError.value = ''
  cancelOpen.value = true
}

async function onReschedule(payload: { startsAt: string; endsAt: string }): Promise<void> {
  if (!selected.value) {
    return
  }
  submitting.value = true
  actionError.value = ''
  try {
    await reschedule(selected.value.id, payload.startsAt, payload.endsAt)
    rescheduleOpen.value = false
  } catch (exception) {
    actionError.value =
      exception instanceof Error ? exception.message : 'No se pudo reprogramar la cita'
  } finally {
    submitting.value = false
  }
}

async function onNotifyReschedule(id: string): Promise<void> {
  submitting.value = true
  actionError.value = ''
  notice.value = ''
  try {
    await notifyReschedule(id)
    notice.value = 'Se notificó a la clínica que reagendarás esta cita.'
  } catch (exception) {
    actionError.value =
      exception instanceof Error
        ? exception.message
        : 'No se pudo enviar la notificación'
  } finally {
    submitting.value = false
  }
}

async function onCancel(reason: string): Promise<void> {
  if (!selected.value) {
    return
  }
  submitting.value = true
  actionError.value = ''
  try {
    await cancel(selected.value.id, reason || undefined)
    cancelOpen.value = false
  } catch (exception) {
    actionError.value =
      exception instanceof Error ? exception.message : 'No se pudo cancelar la cita'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader eyebrow="Portal del paciente" title="Mis citas médicas">
      <template #actions>
        <RouterLink
          :to="{ name: 'patient-book-appointment' }"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
        >
          <IconCalendarPlus class="h-4 w-4" />
          Agendar cita
        </RouterLink>
      </template>
    </AppPageHeader>

    <div
      v-if="error"
      class="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl bg-[#6A5ACD]/15 border border-[#6A5ACD]/30 px-4 py-3 text-sm text-[#B8A7FF]"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400">
      Cargando tus citas…
    </div>

    <AppEmptyState
      v-else-if="upcomingViews.length === 0"
      title="Sin citas próximas"
      description="Agenda una cita para verla aquí."
      :icon="IconCalendarBlankOutline"
    />

    <div v-else class="space-y-4">
      <AppointmentCard
        v-for="appointment in upcomingViews"
        :key="appointment.id"
        :appointment="appointment"
        @view-details="openDetails"
        @reschedule="openReschedule"
      >
        <template #footer>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              :disabled="submitting"
              class="rounded-lg px-2 py-1 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/10 hover:text-amber-200 disabled:opacity-50"
              @click="onNotifyReschedule(appointment.id)"
            >
              Avisar que reagendaré
            </button>
            <button
              type="button"
              class="rounded-lg px-2 py-1 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/10 hover:text-rose-200"
              @click="openCancel(appointment)"
            >
              Cancelar cita
            </button>
          </div>
        </template>
      </AppointmentCard>
    </div>

    <AppointmentDetailModal
      :open="detailOpen"
      :appointment="selected"
      @close="detailOpen = false"
    />

    <RescheduleAppointmentModal
      :open="rescheduleOpen"
      :appointment="selected"
      :submitting="submitting"
      :error="actionError"
      @close="rescheduleOpen = false"
      @submit="onReschedule"
    />

    <CancelAppointmentModal
      :open="cancelOpen"
      :appointment="selected"
      :submitting="submitting"
      :error="actionError"
      @close="cancelOpen = false"
      @confirm="onCancel"
    />
  </div>
</template>
