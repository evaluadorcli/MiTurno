<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { patientsService } from '@/features/patients/services/patients.service'
import type { Patient } from '@/features/patients/types'
import { ApiError } from '@/services/http'
import IconAccountPlus from '~icons/mdi/account-plus'
import IconAccountEdit from '~icons/mdi/account-edit'

const props = withDefaults(
  defineProps<{
    open: boolean
    patient?: Patient | null
    selfService?: boolean
  }>(),
  { patient: null, selfService: false },
)

const emit = defineEmits<{
  close: []
  saved: [patient: Patient]
}>()

const isEditing = computed(() => Boolean(props.patient))
const title = computed(() => {
  if (props.selfService) {
    return 'Editar mi perfil'
  }
  return isEditing.value ? 'Editar paciente' : 'Registrar nuevo paciente'
})
const subtitle = computed(() => {
  if (props.selfService) {
    return 'Actualiza tu información personal y datos de contacto.'
  }
  return isEditing.value
    ? 'Actualiza los datos del expediente.'
    : 'Completa los datos básicos del expediente.'
})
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
  () => [props.open, props.patient] as const,
  ([open, patient]) => {
    if (open) {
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

  if (props.selfService && !props.patient) {
    error.value = 'No se encontró el perfil del paciente.'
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
      ? props.selfService
        ? await patientsService.updateMine(props.patient.id, payload)
        : await patientsService.update(props.patient.id, payload)
      : await patientsService.create(payload)
    emit('saved', patient)
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : props.selfService
          ? 'No se pudo actualizar tu perfil'
          : isEditing.value
            ? 'No se pudo actualizar el paciente'
            : 'No se pudo registrar el paciente'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    :title="title"
    :description="subtitle"
    size="lg"
    :close-on-backdrop="!submitting"
    :close-on-esc="!submitting"
    @close="close"
  >
    <div class="space-y-5">
      <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>

      <section>
        <h4 class="mb-3 text-sm font-bold text-slate-900">Datos personales</h4>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="patient-first-name" class="app-label">Primer nombre *</label>
            <input
              id="patient-first-name"
              v-model="form.firstName"
              type="text"
              required
              maxlength="100"
              class="app-input"
            />
          </div>
          <div>
            <label for="patient-middle-name" class="app-label">Segundo nombre</label>
            <input
              id="patient-middle-name"
              v-model="form.middleName"
              type="text"
              maxlength="100"
              class="app-input"
            />
          </div>
          <div>
            <label for="patient-last-name" class="app-label">Primer apellido *</label>
            <input
              id="patient-last-name"
              v-model="form.lastName"
              type="text"
              required
              maxlength="100"
              class="app-input"
            />
          </div>
          <div>
            <label for="patient-second-last-name" class="app-label">Segundo apellido</label>
            <input
              id="patient-second-last-name"
              v-model="form.secondLastName"
              type="text"
              maxlength="100"
              class="app-input"
            />
          </div>
        </div>
      </section>

      <section>
        <h4 class="mb-3 text-sm font-bold text-slate-900">Identificación</h4>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="patient-national-id" class="app-label">Documento / ID</label>
            <input
              id="patient-national-id"
              v-model="form.nationalId"
              type="text"
              maxlength="30"
              placeholder="001-010190-0001A"
              class="app-input"
            />
          </div>
          <div>
            <label for="patient-birth-date" class="app-label">Fecha de nacimiento *</label>
            <input
              id="patient-birth-date"
              v-model="form.birthDate"
              type="date"
              required
              class="app-input"
            />
          </div>
        </div>
      </section>

      <section>
        <h4 class="mb-3 text-sm font-bold text-slate-900">Contacto</h4>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label for="patient-sex" class="app-label">Sexo</label>
            <select id="patient-sex" v-model="form.sex" class="app-input">
              <option value="">Sin especificar</option>
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div>
            <label for="patient-phone" class="app-label">Teléfono</label>
            <input
              id="patient-phone"
              v-model="form.phone"
              type="tel"
              maxlength="30"
              placeholder="+505 8888-0000"
              class="app-input"
            />
          </div>
          <div>
            <label for="patient-email" class="app-label">Correo</label>
            <input
              id="patient-email"
              v-model="form.email"
              type="email"
              maxlength="150"
              placeholder="paciente@correo.com"
              class="app-input"
            />
          </div>
        </div>
      </section>

      <div>
        <label for="patient-address" class="app-label">Dirección</label>
        <textarea
          id="patient-address"
          v-model="form.address"
          rows="2"
          maxlength="500"
          class="app-input resize-none"
        />
      </div>
    </div>

    <template #footer>
      <button type="button" class="app-btn-secondary" :disabled="submitting" @click="close">
        Cancelar
      </button>
      <button
        type="button"
        class="app-btn-primary"
        :disabled="submitting"
        @click="submit"
      >
        <component :is="isEditing ? IconAccountEdit : IconAccountPlus" class="h-4 w-4" />
        {{ submitting ? 'Guardando…' : submitLabel }}
      </button>
    </template>
  </AppModal>
</template>
