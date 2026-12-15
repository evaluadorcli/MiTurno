<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppModal from '@/components/ui/AppModal.vue'
import IconAccountTie from '~icons/mdi/account-tie'
import IconPlus from '~icons/mdi/plus'
import { ApiError } from '@/services/http'
import { professionalsService } from '../services/professionals.service'
import type { Professional } from '../types'
import { specialtiesService } from '@/features/specialties/services/specialties.service'
import type { Specialty } from '@/features/specialties/types'

const props = withDefaults(
  defineProps<{
    open: boolean
    professional?: Professional | null
  }>(),
  { professional: null },
)

const emit = defineEmits<{
  close: []
  saved: [professional: Professional]
}>()

const specialties = ref<Specialty[]>([])
const loadingSpecialties = ref(false)
const submitting = ref(false)
const error = ref('')
const showNewSpecialty = ref(false)
const newSpecialtyName = ref('')
const creatingSpecialty = ref(false)
const specialtyError = ref('')

const isEditing = computed(() => Boolean(props.professional))
const title = computed(() =>
  isEditing.value ? 'Editar profesional' : 'Nuevo profesional',
)

const form = reactive({
  username: '',
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  licenseNumber: '',
  specialtyId: '',
  isActive: true,
})

function optional(value: string): string | undefined {
  const normalized = value.trim()
  return normalized || undefined
}

function fillForm(professional: Professional | null): void {
  error.value = ''
  showNewSpecialty.value = false
  newSpecialtyName.value = ''
  specialtyError.value = ''
  form.password = ''
  form.isActive = professional ? professional.user.isActive : true
  form.username = professional?.user.username ?? ''
  form.email = professional?.user.email ?? ''
  form.firstName = professional?.firstName ?? ''
  form.lastName = professional?.lastName ?? ''
  form.licenseNumber = professional?.licenseNumber ?? ''
  form.specialtyId = professional?.specialty.id ?? ''
}

async function loadSpecialties(): Promise<void> {
  if (specialties.value.length || loadingSpecialties.value) {
    return
  }
  loadingSpecialties.value = true
  try {
    specialties.value = await specialtiesService.list({ isActive: true, catalog: true })
  } catch {
    specialties.value = []
  } finally {
    loadingSpecialties.value = false
  }
}

watch(
  () => [props.open, props.professional] as const,
  ([open, professional]) => {
    if (open) {
      fillForm(professional)
      void loadSpecialties()
    }
  },
  { immediate: true },
)

function close(): void {
  emit('close')
}

function sortSpecialties(): void {
  specialties.value = [...specialties.value].sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  )
}

async function createSpecialty(): Promise<void> {
  const name = newSpecialtyName.value.trim()
  if (name.length < 2) {
    specialtyError.value = 'Escribe el nombre de la especialidad.'
    return
  }

  creatingSpecialty.value = true
  specialtyError.value = ''

  try {
    const created = await specialtiesService.create({ name })
    specialties.value = [...specialties.value, created]
    sortSpecialties()
    form.specialtyId = created.id
    showNewSpecialty.value = false
    newSpecialtyName.value = ''
  } catch (exception) {
    specialtyError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo crear la especialidad'
  } finally {
    creatingSpecialty.value = false
  }
}

async function submit(): Promise<void> {
  if (
    !form.firstName.trim() ||
    !form.lastName.trim() ||
    !form.licenseNumber.trim() ||
    !form.specialtyId
  ) {
    error.value = 'Nombre, apellidos, licencia y especialidad son obligatorios.'
    return
  }

  submitting.value = true
  error.value = ''

  try {
    const professional = props.professional
      ? await professionalsService.update(props.professional.id, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          licenseNumber: form.licenseNumber.trim(),
          specialtyId: form.specialtyId,
          isActive: form.isActive,
        })
      : await professionalsService.create({
          username: form.username.trim(),
          email: optional(form.email),
          password: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          licenseNumber: form.licenseNumber.trim(),
          specialtyId: form.specialtyId,
          isActive: form.isActive,
        })
    emit('saved', professional)
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : isEditing.value
          ? 'No se pudo actualizar el profesional'
          : 'No se pudo crear el profesional'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    :title="title"
    description="Crea la cuenta de acceso y el registro profesional en la clínica."
    size="lg"
    :close-on-backdrop="!submitting"
    :close-on-esc="!submitting"
    @close="close"
  >
    <div class="space-y-5">
      <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>

      <section v-if="!isEditing">
        <h4 class="mb-3 text-sm font-bold text-white">Cuenta de acceso</h4>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="professional-username" class="app-label">Usuario *</label>
            <input
              id="professional-username"
              v-model="form.username"
              type="text"
              required
              maxlength="50"
              class="app-input"
            />
          </div>
          <div>
            <label for="professional-email" class="app-label">Correo</label>
            <input
              id="professional-email"
              v-model="form.email"
              type="email"
              maxlength="150"
              class="app-input"
            />
          </div>
          <div class="sm:col-span-2">
            <label for="professional-password" class="app-label">Contraseña inicial *</label>
            <input
              id="professional-password"
              v-model="form.password"
              type="password"
              required
              minlength="8"
              class="app-input"
            />
          </div>
        </div>
      </section>

      <section>
        <h4 class="mb-3 text-sm font-bold text-white">Datos profesionales</h4>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="professional-first-name" class="app-label">Nombres *</label>
            <input
              id="professional-first-name"
              v-model="form.firstName"
              type="text"
              required
              maxlength="100"
              class="app-input"
            />
          </div>
          <div>
            <label for="professional-last-name" class="app-label">Apellidos *</label>
            <input
              id="professional-last-name"
              v-model="form.lastName"
              type="text"
              required
              maxlength="100"
              class="app-input"
            />
          </div>
          <div>
            <label for="professional-license" class="app-label">Número de licencia *</label>
            <input
              id="professional-license"
              v-model="form.licenseNumber"
              type="text"
              required
              maxlength="50"
              class="app-input"
            />
          </div>
          <div>
            <label for="professional-specialty" class="app-label">Especialidad *</label>
            <select id="professional-specialty" v-model="form.specialtyId" required class="app-input">
              <option value="" disabled>
                {{ loadingSpecialties ? 'Cargando…' : 'Selecciona una especialidad' }}
              </option>
              <option v-for="item in specialties" :key="item.id" :value="item.id">
                {{ item.name }}
              </option>
            </select>

            <button
              v-if="!showNewSpecialty"
              type="button"
              class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#B8A7FF] transition-colors hover:text-white"
              @click="showNewSpecialty = true; specialtyError = ''"
            >
              <IconPlus class="h-3.5 w-3.5" />
              Agregar nueva especialidad
            </button>

            <div
              v-else
              class="mt-2 space-y-2 rounded-xl border border-[#6A5ACD]/25 bg-neutral-950/60 p-3"
            >
              <label for="professional-new-specialty" class="app-label">
                Nueva especialidad
              </label>
              <div class="flex flex-col gap-2 sm:flex-row">
                <input
                  id="professional-new-specialty"
                  v-model="newSpecialtyName"
                  type="text"
                  maxlength="100"
                  class="app-input flex-1"
                  placeholder="Ej. Cardiología"
                  @keydown.enter.prevent="createSpecialty"
                />
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="app-btn-secondary flex-1 sm:flex-none"
                    :disabled="creatingSpecialty"
                    @click="showNewSpecialty = false; newSpecialtyName = ''; specialtyError = ''"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    class="app-btn-primary flex-1 sm:flex-none"
                    :disabled="creatingSpecialty"
                    @click="createSpecialty"
                  >
                    {{ creatingSpecialty ? 'Creando…' : 'Crear' }}
                  </button>
                </div>
              </div>
              <p v-if="specialtyError" class="text-xs font-medium text-rose-400">
                {{ specialtyError }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <label class="flex items-center gap-3 rounded-xl border border-[#6A5ACD]/20 p-3">
        <input v-model="form.isActive" type="checkbox" class="h-5 w-5 rounded accent-[#6A5ACD]" />
        <span class="text-sm font-medium text-neutral-200">Profesional activo</span>
      </label>
    </div>

    <template #footer>
      <button type="button" class="app-btn-secondary" :disabled="submitting" @click="close">
        Cancelar
      </button>
      <button type="button" class="app-btn-primary" :disabled="submitting" @click="submit">
        <IconAccountTie class="h-4 w-4" />
        {{ submitting ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Crear profesional' }}
      </button>
    </template>
  </AppModal>
</template>
