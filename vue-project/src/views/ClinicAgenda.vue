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
        <h2 class="text-xl font-bold text-white sm:text-2xl">Agenda Médica</h2>
      </div>

      <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:space-x-3">
        <input
          type="date"
          v-model="selectedDate"
          class="w-full rounded-xl border border-[#6A5ACD]/25 bg-neutral-900 px-3 py-2 text-sm font-medium sm:w-auto"
        />
        <button
          v-if="canCreate"
          @click="$emit('new-appointment')"
          class="w-full rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7c6dd8] sm:w-auto"
        >
          + Programar Cita
        </button>
      </div>
    </div>

    <div class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="border-b border-[#6A5ACD]/20 px-4 py-4 sm:px-6">
        <h3 class="font-bold text-white">Agenda del día - {{ selectedDate }}</h3>
      </div>

      <div v-if="dayAppointments.length === 0" class="px-4 py-10 text-center text-sm text-neutral-400 sm:px-6 sm:py-12">
        No hay citas registradas para esta fecha.
      </div>

      <ul v-else class="divide-y divide-white/10">
        <li
          v-for="app in dayAppointments"
          :key="app.id"
          class="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6"
        >
          <div class="flex items-center space-x-4">
            <span class="w-16 text-sm font-bold text-white sm:w-20">{{ app.time }}</span>
            <div>
              <p class="text-sm font-semibold text-white">{{ app.patientName }}</p>
              <p class="text-xs text-neutral-400">{{ app.doctor }} · {{ app.specialty }}</p>
            </div>
          </div>
          <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:space-x-3">
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF]">
              {{ app.status }}
            </span>
            <button
              @click="$emit('view-appointment', app)"
              class="text-[#B8A7FF] hover:text-[#E6E1FF] font-semibold text-xs bg-[#6A5ACD]/15 px-3 py-1.5 rounded-lg transition-colors"
            >
              Ver
            </button>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
