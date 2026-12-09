<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import IconClose from '~icons/mdi/close'
import { ApiError } from '@/services/http'
import { professionalsService } from '../services/professionals.service'
import type { Professional } from '../types'
import { specialtiesService } from '@/features/specialties/services/specialties.service'
import type { Specialty } from '@/features/specialties/types'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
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
    specialties.value = await specialtiesService.list({ isActive: true })
  } catch {
    specialties.value = []
  } finally {
    loadingSpecialties.value = false
  }
}

watch(
  () => [props.isOpen, props.professional] as const,
  ([isOpen, professional]) => {
    if (isOpen) {
      fillForm(professional)
      void loadSpecialties()
    }
  },
  { immediate: true },
)

function close(): void {
  emit('close')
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
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
  >
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-100">
      <div class="bg-blue-600 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10">
        <div>
          <h3 class="font-bold text-lg">{{ title }}</h3>
          <p class="text-xs text-blue-100">
            Crea la cuenta de acceso y el registro profesional en la clínica.
          </p>
        </div>
        <button type="button" class="text-white/80 hover:text-white" aria-label="Cerrar" @click="close">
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

        <div v-if="!isEditing" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Usuario *
            </label>
            <input
              v-model="form.username"
              type="text"
              required
              maxlength="50"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Correo
            </label>
            <input
              v-model="form.email"
              type="email"
              maxlength="150"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Contraseña inicial *
            </label>
            <input
              v-model="form.password"
              type="password"
              required
              minlength="8"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Nombres *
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
              Apellidos *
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
              Número de licencia *
            </label>
            <input
              v-model="form.licenseNumber"
              type="text"
              required
              maxlength="50"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 uppercase mb-1">
              Especialidad *
            </label>
            <select
              v-model="form.specialtyId"
              required
              class="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="" disabled>
                {{ loadingSpecialties ? 'Cargando…' : 'Selecciona una especialidad' }}
              </option>
              <option v-for="item in specialties" :key="item.id" :value="item.id">
                {{ item.name }}
              </option>
            </select>
          </div>
        </div>

        <label class="flex items-center gap-3">
          <input v-model="form.isActive" type="checkbox" class="w-5 h-5 accent-blue-600 rounded" />
          <span class="text-sm font-medium text-gray-700">Profesional activo</span>
        </label>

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
            {{ submitting ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Crear profesional' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
