<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppointmentDetailModal from '@/components/AppointmentDetailModal.vue'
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
      <h2 class="text-2xl font-bold text-gray-900">Historial Médico</h2>
      <p class="text-sm text-gray-500">Consulta tus citas pasadas registradas.</p>
    </div>

    <div
      v-if="error"
      class="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div v-if="loading" class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500">
      Cargando tu historial…
    </div>

    <div v-else-if="pastViews.length === 0" class="bg-white p-8 rounded-3xl border border-gray-100 text-center">
      <p class="text-gray-500">Aún no tienes citas anteriores registradas.</p>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="appointment in pastViews"
        :key="appointment.id"
        class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="flex items-start space-x-4">
          <div class="w-12 h-12 rounded-2xl bg-gray-100 text-gray-600 font-bold flex items-center justify-center text-xl flex-shrink-0">
            <IconHistory class="h-6 w-6" />
          </div>
          <div>
            <h4 class="font-bold text-gray-900">{{ appointment.specialty }} - {{ appointment.doctor }}</h4>
            <p class="text-xs text-gray-500">
              {{ appointment.date }} a las {{ appointment.time }} • {{ appointment.clinic }}
            </p>
          </div>
        </div>
        <div class="flex items-center space-x-3">
          <span class="text-xs font-semibold text-gray-700 bg-gray-100 px-3 py-1 rounded-full">
            {{ appointment.status }}
          </span>
          <button
            class="text-xs font-semibold text-emerald-600 hover:underline"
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
