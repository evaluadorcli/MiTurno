<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import NextAppointmentCard from '@/components/NextAppointmentCard.vue'
import AppointmentCard from '@/components/AppointmentCard.vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import CancelAppointmentModal from '@/features/appointments/components/CancelAppointmentModal.vue'
import RescheduleAppointmentModal from '@/features/appointments/components/RescheduleAppointmentModal.vue'
import { useMyAppointments } from '@/features/appointments/composables/useMyAppointments'
import IconCalendarBlankOutline from '~icons/mdi/calendar-blank-outline'
import IconCalendarPlus from '~icons/mdi/calendar-plus'
import IconHistory from '~icons/mdi/history'
import type { Appointment } from '@/features/appointments/types'
import {
  toAppointmentView,
  type AppointmentView,
} from '@/features/appointments/utils/appointment-format'

const { items, upcoming, past, loading, error, ensureLoaded, loadOne, cancel, reschedule } =
  useMyAppointments()

const selected = ref<Appointment | null>(null)
const detailOpen = ref(false)
const rescheduleOpen = ref(false)
const cancelOpen = ref(false)
const submitting = ref(false)
const actionError = ref('')

onMounted(() => {
  void ensureLoaded()
})

const nextAppointment = computed(() => upcoming.value[0] ?? null)
const nextView = computed<AppointmentView | null>(() =>
  nextAppointment.value ? toAppointmentView(nextAppointment.value) : null,
)
const upcomingViews = computed(() => upcoming.value.slice(1, 4).map(toAppointmentView))
const pastViews = computed(() => past.value.slice(0, 3).map(toAppointmentView))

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
    <AppPageHeader eyebrow="Portal del paciente" title="Mi panel">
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
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="loading"
      class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-6 text-center text-sm text-neutral-400 sm:p-8"
    >
      Cargando tus citas…
    </div>

    <template v-else>
      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-bold text-white">Próxima cita</h2>
          <RouterLink
            to="/portal/paciente/citas"
            class="text-xs font-semibold text-[#B8A7FF] hover:underline"
          >
            Ver todas
          </RouterLink>
        </div>

        <NextAppointmentCard
          v-if="nextView"
          :appointment="nextView"
          @view-details="openDetails"
          @reschedule="openReschedule"
          @cancel="openCancel"
        />
        <AppEmptyState
          v-else
          title="Sin citas próximas"
          description="Agenda una cita para verla aquí."
          :icon="IconCalendarBlankOutline"
        />
      </section>

      <section class="space-y-4">
        <h2 class="text-lg font-bold text-white">Siguientes citas</h2>

        <div v-if="upcomingViews.length" class="space-y-3">
          <AppointmentCard
            v-for="appointment in upcomingViews"
            :key="appointment.id"
            :appointment="appointment"
            @view-details="openDetails"
            @reschedule="openReschedule"
          />
        </div>
        <AppEmptyState
          v-else
          title="Sin más citas próximas"
          :icon="IconCalendarBlankOutline"
        />
      </section>

      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-bold text-white">Citas anteriores</h2>
          <RouterLink
            to="/portal/paciente/historial"
            class="text-xs font-semibold text-[#B8A7FF] hover:underline"
          >
            Ver historial
          </RouterLink>
        </div>

        <div v-if="pastViews.length" class="space-y-3">
          <AppointmentCard
            v-for="appointment in pastViews"
            :key="appointment.id"
            :appointment="appointment"
            is-past
            @view-details="openDetails"
          />
        </div>
        <AppEmptyState
          v-else
          title="Sin citas anteriores"
          :icon="IconHistory"
        />
      </section>
    </template>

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
