<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppointmentCard from '@/components/AppointmentCard.vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconHistory from '~icons/mdi/history'
import { useMyAppointments } from '@/features/appointments/composables/useMyAppointments'
import type { Appointment } from '@/features/appointments/types'
import {
  toAppointmentView,
  type AppointmentView,
} from '@/features/appointments/utils/appointment-format'

const { items, past, loading, error, ensureLoaded, loadOne } = useMyAppointments()

const selected = ref<Appointment | null>(null)
const detailOpen = ref(false)

onMounted(() => {
  void ensureLoaded()
})

const pastViews = computed(() => past.value.map(toAppointmentView))

async function openDetails(view: AppointmentView): Promise<void> {
  const appointment = items.value.find((item) => item.id === view.id)
  if (!appointment) {
    return
  }
  selected.value = appointment
  detailOpen.value = true
  try {
    selected.value = await loadOne(view.id)
  } catch {
    error.value = 'No se pudo cargar el detalle de la cita'
  }
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <AppPageHeader eyebrow="Portal del paciente" title="Historial médico" />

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
      Cargando tu historial…
    </div>

    <AppEmptyState
      v-else-if="pastViews.length === 0"
      title="Sin citas anteriores"
      description="Tus citas pasadas aparecerán aquí."
      :icon="IconHistory"
    />

    <div v-else class="space-y-3">
      <AppointmentCard
        v-for="appointment in pastViews"
        :key="appointment.id"
        :appointment="appointment"
        is-past
        @view-details="openDetails"
      />
    </div>

    <AppointmentDetailModal
      :open="detailOpen"
      :appointment="selected"
      @close="detailOpen = false"
    />
  </div>
</template>
