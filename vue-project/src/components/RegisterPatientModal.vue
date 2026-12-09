<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { patientsService } from '@/features/patients/services/patients.service'
import type { Patient } from '@/features/patients/types'
import { ApiError } from '@/services/http'
import IconClose from '~icons/mdi/close'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
    patient?: Patient | null
  }>(),
  { patient: null },
)

const emit = defineEmits<{
  close: []
  saved: [patient: Patient]
}>()

const isEditing = computed(() => Boolean(props.patient))
const title = computed(() =>
  isEditing.value ? 'Editar Paciente' : 'Registrar Nuevo Paciente',
)
const subtitle = computed(() =>
  isEditing.value
    ? 'Actualiza los datos del expediente.'
    : 'Completa los datos básicos del expediente.',
)
const submitLabel = computed(() =>
  isEditing.value ? 'Guardar cambios' : 'Registrar paciente',
)

const form = reactive({
  firstName: '',
  middleName: '',
  lastName: '',
  secondLastName: '',
  nationalId: '',
  birthDate: '',
  sex: '',
  phone: '',
  email: '',
  address: '',
})

const submitting = ref(false)
const error = ref('')

watch(
  () => [props.isOpen, props.patient] as const,
  ([isOpen, patient]) => {
    if (isOpen) {
      fillForm(patient)
    }
  },
  { immediate: true },
)

function optional(value: string): string | undefined {
  const normalized = value.trim()
  return normalized || undefined
}

function resetForm(): void {
  form.firstName = ''
  form.middleName = ''
  form.lastName = ''
  form.secondLastName = ''
  form.nationalId = ''
  form.birthDate = ''
  form.sex = ''
  form.phone = ''
  form.email = ''
  form.address = ''
  error.value = ''
}

function fillForm(patient: Patient | null): void {
  if (!patient) {
    resetForm()
    return
  }
  form.firstName = patient.firstName
  form.middleName = patient.middleName ?? ''
  form.lastName = patient.lastName
  form.secondLastName = patient.secondLastName ?? ''
  form.nationalId = patient.nationalId ?? ''
  form.birthDate = patient.birthDate.slice(0, 10)
  form.sex = patient.sex ?? ''
  form.phone = patient.phone ?? ''
  form.email = patient.email ?? ''
  form.address = patient.address ?? ''
  error.value = ''
}

function close(): void {
  emit('close')
}

async function submit(): Promise<void> {
  if (!form.firstName.trim() || !form.lastName.trim() || !form.birthDate) {
    error.value = 'El nombre, el apellido y la fecha de nacimiento son obligatorios.'
    return
  }

  submitting.value = true
  error.value = ''

  const payload = {
    firstName: form.firstName.trim(),
    middleName: optional(form.middleName),
    lastName: form.lastName.trim(),
    secondLastName: optional(form.secondLastName),
    nationalId: optional(form.nationalId),
    birthDate: form.birthDate,
    sex: optional(form.sex),
    phone: optional(form.phone),
    email: optional(form.email),
    address: optional(form.address),
  }

  try {
    const patient = props.patient
      ? await patientsService.update(props.patient.id, payload)
      : await patientsService.create(payload)
    emit('saved', patient)
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : isEditing.value
          ? 'No se pudo actualizar el paciente'
          : 'No se pudo registrar el paciente'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100">
      <div class="bg-blue-600 px-6 py-4 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg">{{ title }}</h3>
          <p class="text-xs text-blue-100">{{ subtitle }}</p>
        </div>
        <button class="text-white/80 hover:text-white" type="button" aria-label="Cerrar" @click="close">
          <IconClose class="h-5 w-5" />
        </button>
      </div>

      <form class="p-6 space-y-4" @submit.prevent="submit">
        <div
          v-if="error"
          class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {{ error }}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Primer nombre *
            </label>
            <input
              v-model="form.firstName"
              type="text"
              required
              maxlength="100"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Segundo nombre
            </label>
            <input
              v-model="form.middleName"
              type="text"
              maxlength="100"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Primer apellido *
            </label>
            <input
              v-model="form.lastName"
              type="text"
              required
              maxlength="100"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Segundo apellido
            </label>
            <input
              v-model="form.secondLastName"
              type="text"
              maxlength="100"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Documento / ID
            </label>
            <input
              v-model="form.nationalId"
              type="text"
              maxlength="30"
              placeholder="001-010190-0001A"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Fecha de nacimiento *
            </label>
            <input
              v-model="form.birthDate"
              type="date"
              required
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">Sexo</label>
            <select
              v-model="form.sex"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Sin especificar</option>
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">Teléfono</label>
            <input
              v-model="form.phone"
              type="tel"
              maxlength="30"
              placeholder="+505 8888-0000"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">Correo</label>
            <input
              v-model="form.email"
              type="email"
              maxlength="150"
              placeholder="paciente@correo.com"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">Dirección</label>
          <textarea
            v-model="form.address"
            rows="2"
            maxlength="500"
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div class="pt-2 flex justify-end space-x-3">
          <button
            type="button"
            class="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm"
            @click="close"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold text-sm shadow-sm"
          >
            {{ submitting ? 'Guardando…' : submitLabel }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
