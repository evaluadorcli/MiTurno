<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppointmentCard from '@/components/AppointmentCard.vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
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
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Mis Citas Médicas</h2>
        <p class="text-sm text-gray-500">Consulta y gestiona tus citas programadas.</p>
      </div>
      <RouterLink
        :to="{ name: 'patient-book-appointment' }"
        class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
      >
        + Agendar cita
      </RouterLink>
    </div>

    <div
      v-if="error"
      class="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500">
      Cargando tus citas…
    </div>

    <div v-else-if="upcomingViews.length === 0" class="bg-white p-8 rounded-3xl border border-gray-100 text-center">
      <p class="text-gray-500">No tienes citas próximas programadas.</p>
    </div>

    <div v-else class="space-y-4">
      <div v-for="appointment in upcomingViews" :key="appointment.id" class="space-y-2">
        <AppointmentCard
          :appointment="appointment"
          @view-details="openDetails"
          @reschedule="openReschedule"
        />
        <div class="flex justify-end gap-2">
          <button
            class="text-xs font-semibold text-amber-600 hover:text-amber-800 px-2 py-1 rounded-lg hover:bg-amber-50 transition-colors disabled:opacity-50"
            :disabled="submitting"
            @click="onNotifyReschedule(appointment.id)"
          >
            Informar que reagendaré
          </button>
          <button
            class="text-xs font-semibold text-red-600 hover:text-red-800 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
            @click="openCancel(appointment)"
          >
            Cancelar cita
          </button>
        </div>
      </div>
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
