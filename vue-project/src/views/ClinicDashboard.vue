<script setup>
import { ref, computed } from 'vue'
import IconCalendarToday from '~icons/mdi/calendar-today'
import IconCheckCircleOutline from '~icons/mdi/check-circle-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconCloseCircleOutline from '~icons/mdi/close-circle-outline'
import IconSeatOutline from '~icons/mdi/seat-outline'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconPlus from '~icons/mdi/plus'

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

const statusFilter = ref('todos')

const filteredAppointments = computed(() => {
  if (statusFilter.value === 'todos') return props.appointments
  return props.appointments.filter(a => a.status.toLowerCase() === statusFilter.value.toLowerCase())
})

const totalToday = computed(() => props.appointments.length)
const attended = computed(
  () => props.appointments.filter(a => ['COMPLETED', 'IN_PROGRESS'].includes(a.statusCode)).length,
)
const pending = computed(
  () => props.appointments.filter(a => ['PENDING', 'SCHEDULED'].includes(a.statusCode)).length,
)
const cancelled = computed(
  () => props.appointments.filter(a => a.statusCode === 'CANCELLED').length,
)
const waiting = computed(
  () => props.appointments.filter(a => a.statusCode === 'CONFIRMED').length,
)
const doctorsCount = computed(
  () => new Set(props.appointments.map(a => a.doctor)).size,
)

function statusClass(status) {
  if (status === 'Confirmada' || status === 'Completada') return 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
  if (status === 'Pendiente' || status === 'Programada') return 'bg-amber-500/15 text-amber-300'
  if (status === 'En consulta') return 'bg-violet-500/10 text-violet-300'
  return 'bg-rose-500/15 text-rose-300'
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <!-- Resumen del día (KPI Cards) -->
    <section>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6 sm:gap-4">
        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>Citas de hoy</span>
            <IconCalendarToday class="h-5 w-5" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-white">{{ totalToday }}</h3>
          </div>
        </div>

        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>Atendidos</span>
            <IconCheckCircleOutline class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-[#B8A7FF]">{{ attended }}</h3>
          </div>
        </div>

        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>Pendientes</span>
            <IconClockOutline class="h-5 w-5 text-amber-400" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-amber-400">{{ pending }}</h3>
          </div>
        </div>

        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>Canceladas</span>
            <IconCloseCircleOutline class="h-5 w-5 text-rose-400" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-rose-400">{{ cancelled }}</h3>
          </div>
        </div>

        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>En espera</span>
            <IconSeatOutline class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-[#B8A7FF]">{{ waiting }}</h3>
          </div>
        </div>

        <div class="bg-neutral-900 p-4 sm:p-5 rounded-2xl shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between">
          <div class="flex items-center justify-between text-neutral-400 text-sm font-medium">
            <span>Médicos</span>
            <IconStethoscope class="h-5 w-5 text-[#B8A7FF]" />
          </div>
          <div class="mt-4">
            <h3 class="text-2xl font-black text-white">{{ doctorsCount }}</h3>
          </div>
        </div>
      </div>
    </section>

    <!-- Agenda del día -->
    <section class="bg-neutral-900 rounded-3xl shadow-xs border border-[#6A5ACD]/20 overflow-hidden">
      <div class="p-6 border-b border-[#6A5ACD]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-white">Agenda de Hoy</h2>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:space-x-3">
          <select v-model="statusFilter" class="w-full rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 px-3 py-2 text-sm font-medium text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#6A5ACD] sm:w-auto">
            <option value="todos">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Programada">Programada</option>
            <option value="Confirmada">Confirmada</option>
            <option value="En consulta">En consulta</option>
            <option value="Completada">Completada</option>
            <option value="Cancelada">Cancelada</option>
            <option value="No asistió">No asistió</option>
          </select>
          <button
            v-if="canCreate"
            @click="$emit('new-appointment')"
            class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#7c6dd8] sm:w-auto"
          >
            <IconPlus class="h-4 w-4" />
            Nueva Cita
          </button>
        </div>
      </div>

      <!-- Table -->
      <ul class="divide-y divide-white/10 lg:hidden">
        <li v-for="app in filteredAppointments" :key="app.id" class="space-y-2 px-4 py-4">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-[#B8A7FF]">{{ app.time }}</p>
              <p class="mt-0.5 truncate font-bold text-white">{{ app.patientName }}</p>
            </div>
            <span
              :class="['shrink-0 rounded-full px-3 py-1 text-xs font-semibold', statusClass(app.status)]"
            >
              {{ app.status }}
            </span>
          </div>

          <p class="text-sm text-neutral-300">
            {{ app.doctor }}
            <span class="text-neutral-500">· {{ app.specialty }}</span>
          </p>

          <div class="flex items-center justify-between gap-2 text-xs text-neutral-400">
            <span class="truncate">{{ app.consultorio }} · {{ app.type }}</span>
            <button
              @click="$emit('view-appointment', app)"
              class="shrink-0 rounded-lg bg-[#6A5ACD]/15 px-3 py-1.5 text-xs font-semibold text-[#B8A7FF] transition-colors hover:text-[#E6E1FF]"
            >
              Ver
            </button>
          </div>
        </li>
      </ul>

      <div class="hidden overflow-x-auto lg:block">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-neutral-950 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-[#6A5ACD]/20">
              <th class="py-3.5 px-6">Hora</th>
              <th class="py-3.5 px-6">Paciente</th>
              <th class="py-3.5 px-6">Médico / Especialidad</th>
              <th class="py-3.5 px-6">Consultorio</th>
              <th class="py-3.5 px-6">Tipo</th>
              <th class="py-3.5 px-6">Estado</th>
              <th class="py-3.5 px-6 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10 text-sm">
            <tr v-for="app in filteredAppointments" :key="app.id" class="hover:bg-neutral-800/70 transition-colors">
              <td class="py-4 px-6 font-bold text-white">{{ app.time }}</td>
              <td class="py-4 px-6 font-semibold text-white">{{ app.patientName }}</td>
              <td class="py-4 px-6">
                <p class="font-medium text-white">{{ app.doctor }}</p>
                <p class="text-xs text-neutral-400">{{ app.specialty }}</p>
              </td>
              <td class="py-4 px-6 text-neutral-300 font-medium">{{ app.consultorio }}</td>
              <td class="py-4 px-6">
                <span class="text-xs bg-neutral-800 text-neutral-200 px-2.5 py-1 rounded-full font-medium">{{ app.type }}</span>
              </td>
              <td class="py-4 px-6">
                <span :class="[
                  'text-xs font-semibold px-3 py-1 rounded-full inline-block',
                  statusClass(app.status),
                ]">
                  {{ app.status }}
                </span>
              </td>
              <td class="py-4 px-6 text-right space-x-2">
                <button @click="$emit('view-appointment', app)" class="text-[#B8A7FF] hover:text-[#E6E1FF] font-semibold text-xs bg-[#6A5ACD]/15 px-3 py-1.5 rounded-lg transition-colors">
                  Ver
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
