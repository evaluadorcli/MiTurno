<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
import AppStatusBadge from '@/components/ui/AppStatusBadge.vue'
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
    <div>
      <h2 class="text-xl font-bold text-white sm:text-2xl">Historial Médico</h2>
    </div>

    <div
      v-if="error"
      class="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div v-if="loading" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400">
      Cargando tu historial…
    </div>

    <div v-else-if="pastViews.length === 0" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center">
      <p class="text-neutral-400">Aún no hay citas anteriores.</p>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="appointment in pastViews"
        :key="appointment.id"
        class="bg-neutral-900 p-4 sm:p-6 rounded-2xl shadow-sm border border-[#6A5ACD]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
      >
        <div class="flex min-w-0 items-start space-x-4">
          <div class="w-12 h-12 rounded-2xl bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-xl flex-shrink-0">
            <IconHistory class="h-6 w-6" />
          </div>
          <div>
            <h4 class="min-w-0 break-words text-sm font-bold text-white sm:text-base">{{ appointment.specialty }} - {{ appointment.doctor }}</h4>
            <p class="text-xs text-neutral-400">
              {{ appointment.date }} a las {{ appointment.time }} • {{ appointment.clinic }}
            </p>
          </div>
        </div>
        <div class="flex items-center justify-between gap-3 sm:justify-end">
          <AppStatusBadge :status="appointment.statusCode" size="sm" />
          <button
            class="text-xs font-semibold text-[#B8A7FF] hover:underline"
            @click="openDetails(appointment)"
          >
            Ver detalles
          </button>
        </div>
      </div>
    </div>

    <AppointmentDetailModal
      :open="detailOpen"
      :appointment="selected"
      @close="detailOpen = false"
    />
  </div>
</template>
