<script setup>
import { computed, ref } from 'vue'
import { todayDateKey } from '@/features/clinic/composables/useClinicAppointments'

const props = defineProps({
  appointments: {
    type: Array,
    required: true
  },
  canCreate: {
    type: Boolean,
    default: true
  }
})

defineEmits(['view-appointment', 'new-appointment'])

const selectedDate = ref(todayDateKey())

const dayAppointments = computed(() =>
  props.appointments
    .filter(appointment => appointment.dateKey === selectedDate.value)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
)
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Agenda Médica</h2>
        <p class="text-sm text-gray-500">Citas de la institución para el día seleccionado.</p>
      </div>

      <div class="flex items-center space-x-3">
        <input
          type="date"
          v-model="selectedDate"
          class="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-sm font-medium"
        />
        <button
          v-if="canCreate"
          @click="$emit('new-appointment')"
          class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
        >
          + Programar Cita
        </button>
      </div>
    </div>

    <div class="bg-white rounded-3xl shadow-xs border border-gray-100 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-100">
        <h3 class="font-bold text-gray-900">Agenda del día - {{ selectedDate }}</h3>
      </div>

      <div v-if="dayAppointments.length === 0" class="px-6 py-12 text-center text-sm text-gray-500">
        No hay citas registradas para esta fecha.
      </div>

      <ul v-else class="divide-y divide-gray-100">
        <li
          v-for="app in dayAppointments"
          :key="app.id"
          class="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="flex items-center space-x-4">
            <span class="text-sm font-bold text-gray-900 w-20">{{ app.time }}</span>
            <div>
              <p class="text-sm font-semibold text-gray-900">{{ app.patientName }}</p>
              <p class="text-xs text-gray-500">{{ app.doctor }} · {{ app.specialty }}</p>
            </div>
          </div>
          <div class="flex items-center space-x-3">
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 text-blue-700">
              {{ app.status }}
            </span>
            <button
              @click="$emit('view-appointment', app)"
              class="text-blue-600 hover:text-blue-800 font-semibold text-xs bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              Ver
            </button>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
