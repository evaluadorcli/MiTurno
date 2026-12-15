<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import { ApiError } from '@/services/http'
import { patientsService } from '@/features/patients/services/patients.service'
import { patientFullName, type Patient } from '@/features/patients/types'
import { useMyAppointments } from '@/features/appointments/composables/useMyAppointments'
import { appointmentsService } from '@/features/appointments/services/appointments.service'
import type {
  Appointment,
  AvailabilityHospital,
  AvailabilityProfessional,
  AvailabilitySlot,
} from '@/features/appointments/types'
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/features/appointments/utils/appointment-format'
import IconCheckBold from '~icons/mdi/check-bold'

const { create } = useMyAppointments()

const patients = ref<Patient[]>([])
const hospitals = ref<AvailabilityHospital[]>([])
const professionals = ref<AvailabilityProfessional[]>([])
const slots = ref<AvailabilitySlot[]>([])
const loadingCatalog = ref(false)
const loadingProfessionals = ref(false)
const loadingSlots = ref(false)
const submitting = ref(false)
const catalogError = ref('')
const professionalsError = ref('')
const slotsError = ref('')
const submitError = ref('')
const created = ref<Appointment | null>(null)

const form = reactive({
  patientId: '',
  hospitalId: '',
  specialtyId: '',
  professionalId: '',
  date: '',
  startsAt: '',
  reason: '',
})

const minDate = todayInManagua()
let professionalsRequestId = 0
let slotsRequestId = 0

const selectedPatient = computed(
  () => patients.value.find((patient) => patient.id === form.patientId) ?? null,
)
const selectedHospital = computed(
  () => hospitals.value.find((hospital) => hospital.id === form.hospitalId) ?? null,
)
const selectedProfessional = computed(
  () => professionals.value.find((professional) => professional.id === form.professionalId) ?? null,
)
const selectedSlot = computed(
  () => slots.value.find((slot) => slot.startsAt === form.startsAt) ?? null,
)

const specialties = computed(() => {
  const unique = new Map<string, string>()
  for (const professional of professionals.value) {
    unique.set(professional.specialty.id, professional.specialty.name)
  }
  return [...unique.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

const filteredProfessionals = computed(() =>
  professionals.value.filter(
    (professional) => professional.specialty.id === form.specialtyId,
  ),
)

const specialtyName = computed(() => selectedProfessional.value?.specialty.name ?? '')

const canSubmit = computed(() =>
  Boolean(
    form.patientId &&
      form.hospitalId &&
      form.professionalId &&
      form.startsAt,
  ),
)

const selectedDateTimeLabel = computed(() => {
  if (!form.startsAt) {
    return 'Sin seleccionar'
  }
  return `${formatAppointmentDate(form.startsAt)} · ${formatAppointmentTime(form.startsAt)}`
})

const createdDateTimeLabel = computed(() => {
  if (!created.value) {
    return ''
  }
  return `${formatAppointmentDate(created.value.startsAt)} · ${formatAppointmentTime(created.value.startsAt)}`
})

const createdPatientName = computed(() => {
  if (!created.value) {
    return ''
  }
  return `${created.value.patient.firstName} ${created.value.patient.lastName}`.trim()
})

onMounted(() => {
  void loadCatalog()
})

async function loadCatalog(): Promise<void> {
  loadingCatalog.value = true
  catalogError.value = ''

  try {
    const [patientList, hospitalList] = await Promise.all([
      patientsService.getMine(),
      appointmentsService.listAvailabilityHospitals(),
    ])
    patients.value = patientList
    hospitals.value = hospitalList
    form.patientId = patientList[0]?.id ?? ''
    form.date = minDate
  } catch (exception) {
    catalogError.value = errorMessage(
      exception,
      'No se pudieron cargar los pacientes y las clínicas',
    )
  } finally {
    loadingCatalog.value = false
  }
}

async function loadProfessionals(): Promise<void> {
  const requestId = ++professionalsRequestId
  professionals.value = []
  professionalsError.value = ''

  if (!form.hospitalId) {
    loadingProfessionals.value = false
    return
  }

  loadingProfessionals.value = true

  try {
    const result = await appointmentsService.listAvailabilityProfessionals(
      form.hospitalId,
    )
    if (requestId === professionalsRequestId) {
      professionals.value = result
    }
  } catch (exception) {
    if (requestId === professionalsRequestId) {
      professionalsError.value = errorMessage(
        exception,
        'No se pudieron cargar los profesionales de la clínica',
      )
    }
  } finally {
    if (requestId === professionalsRequestId) {
      loadingProfessionals.value = false
    }
  }
}

async function loadSlots(): Promise<void> {
  const requestId = ++slotsRequestId
  slots.value = []
  form.startsAt = ''
  slotsError.value = ''

  if (!form.hospitalId || !form.professionalId || !form.date) {
    loadingSlots.value = false
    return
  }

  loadingSlots.value = true

  try {
    const result = await appointmentsService.listAvailabilitySlots({
      hospitalId: form.hospitalId,
      professionalId: form.professionalId,
      date: form.date,
    })
    if (requestId === slotsRequestId) {
      slots.value = result.slots
    }
  } catch (exception) {
    if (requestId === slotsRequestId) {
      slotsError.value = errorMessage(
        exception,
        'No se pudieron consultar los horarios disponibles',
      )
    }
  } finally {
    if (requestId === slotsRequestId) {
      loadingSlots.value = false
    }
  }
}

function onHospitalChange(): void {
  form.specialtyId = ''
  form.professionalId = ''
  slots.value = []
  form.startsAt = ''
  void loadProfessionals()
}

function onSpecialtyChange(): void {
  if (
    form.professionalId &&
    !filteredProfessionals.value.some(
      (professional) => professional.id === form.professionalId,
    )
  ) {
    form.professionalId = ''
    slots.value = []
    form.startsAt = ''
  }
}

function onProfessionalChange(): void {
  void loadSlots()
}

function onDateChange(): void {
  void loadSlots()
}

async function submitBooking(): Promise<void> {
  if (!canSubmit.value || submitting.value) {
    return
  }

  submitting.value = true
  submitError.value = ''

  try {
    created.value = await create({
      patientId: form.patientId,
      hospitalId: form.hospitalId,
      professionalId: form.professionalId,
      startsAt: form.startsAt,
      reason: form.reason.trim() || undefined,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (exception) {
    submitError.value = errorMessage(exception, 'No se pudo agendar la cita')
  } finally {
    submitting.value = false
  }
}

function resetBooking(): void {
  created.value = null
  submitError.value = ''
  form.hospitalId = ''
  form.specialtyId = ''
  form.professionalId = ''
  form.date = minDate
  form.startsAt = ''
  form.reason = ''
  professionals.value = []
  slots.value = []
}

function todayInManagua(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )

  return `${values.year}-${values.month}-${values.day}`
}

function doctorName(professional: AvailabilityProfessional): string {
  return `Dr(a). ${professional.firstName} ${professional.lastName}`
}

function errorMessage(exception: unknown, fallback: string): string {
  return exception instanceof ApiError ? exception.message : fallback
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div v-if="created" class="max-w-2xl mx-auto bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm overflow-hidden">
      <div class="bg-gradient-to-r from-[#6A5ACD] to-[#2A2455] px-6 py-8 text-white text-center">
        <div class="w-16 h-16 bg-white/15 rounded-full flex items-center justify-center mx-auto">
          <IconCheckBold class="h-8 w-8" />
        </div>
        <h2 class="mt-4 text-2xl font-black tracking-tight">¡Cita agendada correctamente!</h2>
        <p class="mt-1 text-sm text-[#E6E1FF]/90">Tu turno quedó registrado en la clínica seleccionada.</p>
      </div>

      <div class="p-6 space-y-5">
        <div class="rounded-2xl bg-[#6A5ACD]/15 border border-[#6A5ACD]/20 p-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-[#B8A7FF]">Clínica donde te atenderás</p>
          <p class="mt-1 text-lg font-bold text-white">{{ created.hospital.name }}</p>
          <p class="text-sm text-neutral-300">{{ selectedHospital?.address }}</p>
          <p v-if="selectedHospital?.phone" class="text-sm text-neutral-300">{{ selectedHospital.phone }}</p>
        </div>

        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt class="text-xs font-semibold uppercase text-neutral-400">Paciente</dt>
            <dd class="mt-1 font-semibold text-white">{{ createdPatientName }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase text-neutral-400">Especialidad</dt>
            <dd class="mt-1 font-semibold text-white">
              {{ created.professional.specialty?.name ?? specialtyName }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase text-neutral-400">Profesional</dt>
            <dd class="mt-1 font-semibold text-white">
              Dr(a). {{ created.professional.firstName }} {{ created.professional.lastName }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase text-neutral-400">Fecha y hora</dt>
            <dd class="mt-1 font-semibold text-white">{{ createdDateTimeLabel }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-xs font-semibold uppercase text-neutral-400">Motivo</dt>
            <dd class="mt-1 text-neutral-200">{{ created.reason || 'No especificado' }}</dd>
          </div>
        </dl>

        <div class="flex flex-col sm:flex-row gap-3 pt-2">
          <RouterLink
            :to="{ name: 'patient-appointments' }"
            class="inline-flex w-full items-center justify-center rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
          >
            Ver mis citas
          </RouterLink>
          <BaseButton
            buttonText="Agendar otra cita"
            variant="outline"
            class="w-full sm:w-auto"
            @click="resetBooking"
          />
        </div>
      </div>
    </div>

    <template v-else>
      <AppPageHeader
        eyebrow="Portal del paciente"
        title="Agendar cita"
        description="Selecciona clínica, especialidad, profesional y horario."
      />

      <div
        v-if="catalogError"
        class="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
        role="alert"
      >
        {{ catalogError }}
      </div>

      <div
        v-if="loadingCatalog"
        class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400"
      >
        Cargando pacientes y clínicas…
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div class="lg:col-span-2 space-y-5">
          <section class="bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm p-6 space-y-4">
            <div class="flex items-start gap-3">
              <span class="w-8 h-8 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center flex-shrink-0">1</span>
              <div>
                <h3 class="font-bold text-white">Paciente</h3>
                <p class="text-sm text-neutral-400">Selecciona para quién será la cita.</p>
              </div>
            </div>

            <select
              v-model="form.patientId"
              class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
              :disabled="patients.length === 0"
            >
              <option value="">Selecciona un paciente</option>
              <option v-for="patient in patients" :key="patient.id" :value="patient.id">
                {{ patientFullName(patient) }}
              </option>
            </select>

            <p v-if="patients.length === 0" class="text-sm text-neutral-400">
              Tu cuenta no tiene pacientes vinculados.
            </p>
          </section>

          <section class="bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm p-6 space-y-4">
            <div class="flex items-start gap-3">
              <span class="w-8 h-8 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center flex-shrink-0">2</span>
              <div>
                <h3 class="font-bold text-white">Clínica</h3>
                <p class="text-sm text-neutral-400">Elige la institución donde deseas atenderte.</p>
              </div>
            </div>

            <select
              v-model="form.hospitalId"
              class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
              :disabled="hospitals.length === 0"
              @change="onHospitalChange"
            >
              <option value="">Selecciona una clínica</option>
              <option v-for="hospital in hospitals" :key="hospital.id" :value="hospital.id">
                {{ hospital.name }}
              </option>
            </select>

            <p v-if="hospitals.length === 0" class="text-sm text-neutral-400">
              No hay clínicas con profesionales disponibles registrados.
            </p>

            <div
              v-if="selectedHospital"
              class="rounded-2xl bg-[#6A5ACD]/15 border border-[#6A5ACD]/20 p-4 space-y-1"
            >
              <div class="flex items-center justify-between gap-3">
                <p class="font-bold text-white">{{ selectedHospital.name }}</p>
                <span class="text-[10px] font-bold uppercase tracking-wide text-[#B8A7FF] bg-[#6A5ACD]/20 px-2 py-1 rounded-full">
                  {{ selectedHospital.code }}
                </span>
              </div>
              <p class="text-sm text-neutral-300">{{ selectedHospital.address }}</p>
              <p v-if="selectedHospital.phone" class="text-sm text-neutral-300">
                Teléfono: {{ selectedHospital.phone }}
              </p>
              <p class="text-xs font-semibold text-[#B8A7FF]">
                {{ selectedHospital.professionalsCount }} profesional(es) disponible(s)
              </p>
            </div>
          </section>

          <section class="bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm p-6 space-y-4">
            <div class="flex items-start gap-3">
              <span class="w-8 h-8 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center flex-shrink-0">3</span>
              <div>
                <h3 class="font-bold text-white">Especialidad y profesional</h3>
                <p class="text-sm text-neutral-400">Selecciona el área médica y el especialista.</p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
                  Especialidad
                </label>
                <select
                  v-model="form.specialtyId"
                  class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
                  :disabled="!form.hospitalId || loadingProfessionals"
                  @change="onSpecialtyChange"
                >
                  <option value="">Selecciona una especialidad</option>
                  <option v-for="specialty in specialties" :key="specialty.id" :value="specialty.id">
                    {{ specialty.name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
                  Profesional
                </label>
                <select
                  v-model="form.professionalId"
                  class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
                  :disabled="!form.specialtyId || loadingProfessionals"
                  @change="onProfessionalChange"
                >
                  <option value="">Selecciona un profesional</option>
                  <option
                    v-for="professional in filteredProfessionals"
                    :key="professional.id"
                    :value="professional.id"
                  >
                    {{ doctorName(professional) }}
                  </option>
                </select>
              </div>
            </div>

            <p v-if="loadingProfessionals" class="text-sm text-neutral-400">
              Cargando profesionales de la clínica…
            </p>
            <p v-else-if="professionalsError" class="text-sm text-rose-400" role="alert">
              {{ professionalsError }}
            </p>
            <p
              v-else-if="form.hospitalId && professionals.length === 0"
              class="text-sm text-neutral-400"
            >
              La clínica seleccionada aún no tiene profesionales disponibles.
            </p>
          </section>

          <section class="bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm p-6 space-y-4">
            <div class="flex items-start gap-3">
              <span class="w-8 h-8 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center flex-shrink-0">4</span>
              <div>
                <h3 class="font-bold text-white">Fecha y horario</h3>
                <p class="text-sm text-neutral-400">Consulta los turnos libres del profesional.</p>
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-neutral-300 uppercase mb-1">
                Fecha de la cita
              </label>
              <input
                v-model="form.date"
                type="date"
                :min="minDate"
                class="w-full sm:w-64 px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
                :disabled="!form.professionalId"
                @change="onDateChange"
              />
            </div>

            <p v-if="loadingSlots" class="text-sm text-neutral-400">
              Consultando horarios disponibles…
            </p>
            <p v-else-if="slotsError" class="text-sm text-rose-400" role="alert">
              {{ slotsError }}
            </p>
            <p
              v-else-if="form.professionalId && form.date && slots.length === 0"
              class="text-sm text-neutral-400"
            >
              No hay horarios disponibles para esta fecha. Prueba con otro día.
            </p>

            <div v-else-if="slots.length > 0" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                v-for="slot in slots"
                :key="slot.startsAt"
                type="button"
                :class="[
                  'py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all',
                  form.startsAt === slot.startsAt
                    ? 'bg-[#6A5ACD] text-white border-[#6A5ACD] shadow-sm'
                    : 'bg-neutral-900 text-neutral-200 border-[#6A5ACD]/25 hover:border-[#B8A7FF]',
                ]"
                @click="form.startsAt = slot.startsAt"
              >
                {{ formatAppointmentTime(slot.startsAt) }}
              </button>
            </div>

            <p v-if="selectedSlot" class="text-xs text-neutral-400">
              Turno seleccionado: {{ selectedDateTimeLabel }} (hora de Nicaragua).
            </p>
          </section>

          <section class="bg-neutral-900 rounded-3xl border border-[#6A5ACD]/20 shadow-sm p-6 space-y-4">
            <div class="flex items-start gap-3">
              <span class="w-8 h-8 rounded-full bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center flex-shrink-0">5</span>
              <div>
                <h3 class="font-bold text-white">Motivo de consulta</h3>
                <p class="text-sm text-neutral-400">Opcional. Ayuda al profesional a prepararse.</p>
              </div>
            </div>

            <textarea
              v-model="form.reason"
              rows="3"
              maxlength="500"
              placeholder="Ej. Dolor de cabeza recurrente"
              class="w-full px-4 py-2.5 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950 text-white focus:ring-2 focus:ring-[#B8A7FF] focus:outline-none"
            />
            <p class="text-xs text-neutral-500 text-right">{{ form.reason.length }}/500</p>
          </section>
        </div>

        <aside class="lg:sticky lg:top-24">
          <div class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-6 space-y-5 text-white shadow-xl">
            <div>
              <p class="text-xs font-semibold uppercase tracking-widest text-[#B8A7FF]">Resumen</p>
              <h3 class="text-lg font-bold mt-1">Tu nueva cita</h3>
            </div>

            <dl class="space-y-3 text-sm">
              <div>
                <dt class="text-xs text-neutral-500">Paciente</dt>
                <dd class="font-semibold">
                  {{ selectedPatient ? patientFullName(selectedPatient) : 'Sin seleccionar' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">Clínica</dt>
                <dd class="font-semibold">
                  {{ selectedHospital?.name ?? 'Sin seleccionar' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">Especialidad</dt>
                <dd class="font-semibold">
                  {{ selectedProfessional?.specialty.name ?? 'Sin seleccionar' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">Profesional</dt>
                <dd class="font-semibold">
                  {{ selectedProfessional ? doctorName(selectedProfessional) : 'Sin seleccionar' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">Fecha y hora</dt>
                <dd class="font-semibold">{{ selectedDateTimeLabel }}</dd>
              </div>
            </dl>

            <p
              v-if="!canSubmit"
              class="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300"
            >
              Completa la clínica, el profesional y el horario para confirmar.
            </p>

            <p
              v-if="submitError"
              class="rounded-xl bg-rose-500/20 border border-rose-500/40 px-3 py-2 text-xs text-rose-200"
              role="alert"
            >
              {{ submitError }}
            </p>

            <BaseButton
              buttonText="Confirmar cita"
              block
              :disabled="!canSubmit || submitting"
              @click="submitBooking"
            />
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>
