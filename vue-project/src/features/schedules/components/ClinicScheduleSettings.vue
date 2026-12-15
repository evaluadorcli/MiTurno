<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import { ApiError } from '@/services/http'
import { professionalsService } from '@/features/professionals/services/professionals.service'
import type { Professional } from '@/features/professionals/types'
import { professionalFullName } from '@/features/professionals/types'
import { schedulesService } from '../services/schedules.service'
import {
  SCHEDULE_DAY_LABELS,
  SCHEDULE_DAYS,
  type Schedule,
  type ScheduleDayOfWeek,
} from '../types'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconPencilOutline from '~icons/mdi/pencil-outline'
import IconPlus from '~icons/mdi/plus'

const props = withDefaults(
  defineProps<{
    canManage?: boolean
    hospitalId?: string | null
  }>(),
  { canManage: false, hospitalId: null },
)

const professionals = ref<Professional[]>([])
const selectedProfessionalId = ref('')
const schedules = ref<Schedule[]>([])
const loadingProfessionals = ref(false)
const loadingSchedules = ref(false)
const saving = ref(false)
const togglingId = ref('')
const error = ref('')
const notice = ref('')

const form = reactive({
  id: '' as string,
  dayOfWeek: 1 as ScheduleDayOfWeek,
  startTime: '08:00',
  endTime: '12:00',
  slotDurationMinutes: 30,
})

const isEditing = computed(() => Boolean(form.id))

const groupedSchedules = computed(() =>
  SCHEDULE_DAYS.map((day) => ({
    day,
    label: SCHEDULE_DAY_LABELS[day],
    items: schedules.value
      .filter((schedule) => schedule.dayOfWeek === day)
      .sort((left, right) => left.startTime.localeCompare(right.startTime)),
  })),
)

const hasSchedules = computed(() => schedules.value.length > 0)

function errorMessage(exception: unknown, fallback: string): string {
  return exception instanceof ApiError ? exception.message : fallback
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function resetForm(): void {
  form.id = ''
  form.dayOfWeek = 1
  form.startTime = '08:00'
  form.endTime = '12:00'
  form.slotDurationMinutes = 30
}

async function loadProfessionals(): Promise<void> {
  if (!props.hospitalId) {
    return
  }

  loadingProfessionals.value = true
  error.value = ''

  try {
    const page = await professionalsService.list({
      limit: 100,
      isActive: true,
      hospitalId: props.hospitalId,
    })
    professionals.value = page.items

    if (!selectedProfessionalId.value && page.items[0]) {
      selectedProfessionalId.value = page.items[0].id
    }

    await loadSchedules()
  } catch (exception) {
    error.value = errorMessage(
      exception,
      'No se pudieron cargar los profesionales de la clínica',
    )
  } finally {
    loadingProfessionals.value = false
  }
}

async function loadSchedules(): Promise<void> {
  if (!selectedProfessionalId.value) {
    schedules.value = []
    return
  }

  loadingSchedules.value = true
  error.value = ''

  try {
    const page = await schedulesService.list({
      professionalId: selectedProfessionalId.value,
      hospitalId: props.hospitalId ?? undefined,
      limit: 100,
    })
    schedules.value = page.items
  } catch (exception) {
    schedules.value = []
    error.value = errorMessage(
      exception,
      'No se pudieron cargar los horarios del profesional',
    )
  } finally {
    loadingSchedules.value = false
  }
}

function onProfessionalChange(): void {
  resetForm()
  notice.value = ''
  void loadSchedules()
}

function startEdit(schedule: Schedule): void {
  form.id = schedule.id
  form.dayOfWeek = schedule.dayOfWeek
  form.startTime = schedule.startTime
  form.endTime = schedule.endTime
  form.slotDurationMinutes = schedule.slotDurationMinutes
  error.value = ''
  notice.value = ''
}

async function submit(): Promise<void> {
  if (!selectedProfessionalId.value) {
    error.value = 'Selecciona un profesional para configurar sus horarios.'
    return
  }

  if (!form.startTime || !form.endTime) {
    error.value = 'Indica la hora de inicio y de fin.'
    return
  }

  if (toMinutes(form.endTime) <= toMinutes(form.startTime)) {
    error.value = 'La hora de fin debe ser posterior a la hora de inicio.'
    return
  }

  if (!Number.isInteger(form.slotDurationMinutes) || form.slotDurationMinutes < 1) {
    error.value = 'La duración del turno debe ser mayor que cero.'
    return
  }

  if (form.slotDurationMinutes > toMinutes(form.endTime) - toMinutes(form.startTime)) {
    error.value = 'La duración del turno no puede superar el rango del horario.'
    return
  }

  saving.value = true
  error.value = ''
  notice.value = ''

  try {
    if (isEditing.value) {
      await schedulesService.update(form.id, {
        dayOfWeek: form.dayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        slotDurationMinutes: form.slotDurationMinutes,
      })
      notice.value = 'Horario actualizado correctamente.'
    } else {
      await schedulesService.create({
        professionalId: selectedProfessionalId.value,
        hospitalId: props.hospitalId ?? undefined,
        dayOfWeek: form.dayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        slotDurationMinutes: form.slotDurationMinutes,
      })
      notice.value = 'Horario agregado correctamente.'
    }

    resetForm()
    await loadSchedules()
  } catch (exception) {
    error.value = errorMessage(exception, 'No se pudo guardar el horario')
  } finally {
    saving.value = false
  }
}

async function toggleActive(schedule: Schedule): Promise<void> {
  togglingId.value = schedule.id
  error.value = ''
  notice.value = ''

  try {
    const updated = await schedulesService.update(schedule.id, {
      isActive: !schedule.isActive,
    })
    schedules.value = schedules.value.map((item) =>
      item.id === updated.id ? updated : item,
    )
    notice.value = updated.isActive
      ? 'Horario activado correctamente.'
      : 'Horario desactivado correctamente.'
  } catch (exception) {
    error.value = errorMessage(exception, 'No se pudo actualizar el horario')
  } finally {
    togglingId.value = ''
  }
}

onMounted(() => {
  void loadProfessionals()
})
</script>

<template>
  <div class="bg-neutral-900 p-8 rounded-3xl shadow-xs border border-[#6A5ACD]/20 space-y-6">
    <div>
      <h3 class="font-bold text-white text-lg">Horarios de atención</h3>
      <p class="text-sm text-neutral-400">
        Define los días, horas y duración de los turnos con que la clínica permite
        agendar citas. Sin horarios activos no se muestran turnos disponibles.
      </p>
    </div>

    <AppAlert v-if="!hospitalId" tone="warning">
      Tu usuario no tiene una clínica asignada. Asigna una institución para configurar
      horarios de atención.
    </AppAlert>

    <template v-else>
      <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>
      <AppAlert v-if="notice" tone="success">{{ notice }}</AppAlert>

      <div>
        <label for="schedule-professional" class="app-label">Profesional</label>
        <select
          id="schedule-professional"
          v-model="selectedProfessionalId"
          :disabled="loadingProfessionals || professionals.length === 0"
          class="app-input"
          @change="onProfessionalChange"
        >
          <option value="">
            {{ loadingProfessionals ? 'Cargando profesionales…' : 'Selecciona un profesional' }}
          </option>
          <option
            v-for="professional in professionals"
            :key="professional.id"
            :value="professional.id"
          >
            Dr(a). {{ professionalFullName(professional) }} — {{ professional.specialty.name }}
          </option>
        </select>
        <p v-if="!loadingProfessionals && professionals.length === 0" class="mt-2 text-xs text-amber-300">
          La clínica aún no tiene profesionales activos registrados.
        </p>
      </div>

      <template v-if="selectedProfessionalId">
        <section
          v-if="props.canManage"
          class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-950 p-5 space-y-4"
        >
          <div class="flex items-center gap-2">
            <IconCalendarClock class="h-5 w-5 text-[#B8A7FF]" />
            <h4 class="text-sm font-bold text-white">
              {{ isEditing ? 'Editar horario' : 'Agregar horario' }}
            </h4>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label for="schedule-day" class="app-label">Día</label>
              <select id="schedule-day" v-model.number="form.dayOfWeek" class="app-input">
                <option v-for="day in SCHEDULE_DAYS" :key="day" :value="day">
                  {{ SCHEDULE_DAY_LABELS[day] }}
                </option>
              </select>
            </div>
            <div>
              <label for="schedule-start" class="app-label">Hora de inicio</label>
              <input id="schedule-start" v-model="form.startTime" type="time" class="app-input" />
            </div>
            <div>
              <label for="schedule-end" class="app-label">Hora de fin</label>
              <input id="schedule-end" v-model="form.endTime" type="time" class="app-input" />
            </div>
            <div>
              <label for="schedule-duration" class="app-label">Duración (min)</label>
              <input
                id="schedule-duration"
                v-model.number="form.slotDurationMinutes"
                type="number"
                min="1"
                max="480"
                class="app-input"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="app-btn-primary" :disabled="saving" @click="submit">
              <IconPlus class="h-4 w-4" />
              {{ saving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Agregar horario' }}
            </button>
            <button
              v-if="isEditing"
              type="button"
              class="app-btn-secondary"
              :disabled="saving"
              @click="resetForm"
            >
              Cancelar edición
            </button>
          </div>
        </section>

        <AppAlert v-else tone="info">
          Solo los administradores de la clínica pueden modificar los horarios de atención.
        </AppAlert>

        <div v-if="loadingSchedules" class="text-sm text-neutral-400" role="status">
          Cargando horarios…
        </div>

        <div v-else-if="!hasSchedules" class="rounded-2xl border border-dashed border-amber-500/30 bg-amber-500/10 px-4 py-6 text-sm text-amber-300">
          Este profesional todavía no tiene horarios configurados. Agrega al menos un
          horario para que sus turnos aparezcan disponibles al agendar una cita.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="group in groupedSchedules"
            :key="group.day"
            class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4"
          >
            <p class="text-xs font-bold uppercase tracking-wide text-neutral-400">
              {{ group.label }}
            </p>

            <p v-if="group.items.length === 0" class="mt-2 text-sm text-neutral-500">
              Sin horarios
            </p>

            <div v-else class="mt-2 space-y-2">
              <div
                v-for="schedule in group.items"
                :key="schedule.id"
                class="flex flex-col gap-3 rounded-xl border border-[#6A5ACD]/20 bg-neutral-950 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="flex items-center gap-2 text-sm font-semibold text-white">
                  <IconClockOutline class="h-4 w-4 text-neutral-400" />
                  {{ schedule.startTime }} – {{ schedule.endTime }}
                  <span class="text-xs font-normal text-neutral-400">
                    ({{ schedule.slotDurationMinutes }} min por turno)
                  </span>
                </div>

                <div class="flex items-center gap-2">
                  <span
                    :class="[
                      'text-xs font-semibold px-2.5 py-1 rounded-full',
                      schedule.isActive
                        ? 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
                        : 'bg-neutral-800 text-neutral-300',
                    ]"
                  >
                    {{ schedule.isActive ? 'Activo' : 'Inactivo' }}
                  </span>

                  <template v-if="props.canManage">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1.5 text-xs font-semibold text-neutral-200 border border-[#6A5ACD]/20 hover:bg-neutral-800"
                      @click="startEdit(schedule)"
                    >
                      <IconPencilOutline class="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      class="rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                      :class="
                        schedule.isActive
                          ? 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/15'
                          : 'bg-[#6A5ACD]/15 text-[#B8A7FF] hover:bg-[#6A5ACD]/20'
                      "
                      :disabled="togglingId === schedule.id"
                      @click="toggleActive(schedule)"
                    >
                      {{ schedule.isActive ? 'Desactivar' : 'Activar' }}
                    </button>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>
