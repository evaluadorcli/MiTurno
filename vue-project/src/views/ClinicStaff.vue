<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ApiError } from '@/services/http'
import { professionalsService } from '@/features/professionals/services/professionals.service'
import type { Professional } from '@/features/professionals/types'
import { professionalFullName } from '@/features/professionals/types'
import ProfessionalFormModal from '@/features/professionals/components/ProfessionalFormModal.vue'

const props = withDefaults(
  defineProps<{
    canManage?: boolean
  }>(),
  { canManage: false },
)

const professionals = ref<Professional[]>([])
const loading = ref(false)
const error = ref('')
const notice = ref('')
const formOpen = ref(false)
const selected = ref<Professional | null>(null)

const activeCount = computed(
  () => professionals.value.filter((item) => item.isActive && item.user.isActive).length,
)

async function loadProfessionals(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const page = await professionalsService.list({ limit: 100 })
    professionals.value = page.items
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar los profesionales'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadProfessionals()
})

function openCreate(): void {
  selected.value = null
  formOpen.value = true
}

function openEdit(professional: Professional): void {
  selected.value = professional
  formOpen.value = true
}

function handleSaved(): void {
  formOpen.value = false
  notice.value = selected.value
    ? 'Profesional actualizado correctamente.'
    : 'Profesional creado correctamente.'
  selected.value = null
  void loadProfessionals()
}
</script>

<template>
  <div class="space-y-6 pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Médicos y Personal Clínico</h2>
        <p class="text-sm text-gray-500">
          {{ activeCount }} profesionales activos en la institución.
        </p>
      </div>
      <button
        v-if="props.canManage"
        type="button"
        class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
        @click="openCreate"
      >
        + Nuevo profesional
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500">
      Cargando profesionales…
    </div>

    <div
      v-else-if="professionals.length === 0"
      class="bg-white p-8 rounded-3xl border border-gray-100 text-center text-sm text-gray-500"
    >
      Aún no hay profesionales registrados en la institución.
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="professional in professionals"
        :key="professional.id"
        class="bg-white rounded-3xl p-6 shadow-xs border border-gray-100 flex flex-col justify-between space-y-4"
      >
        <div class="flex items-start justify-between">
          <div class="flex items-center space-x-4">
            <div class="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-base">
              {{ professional.firstName.slice(0, 1) }}{{ professional.lastName.slice(0, 1) }}
            </div>
            <div>
              <h3 class="font-bold text-gray-900 text-base">
                Dr(a). {{ professionalFullName(professional) }}
              </h3>
              <p class="text-xs text-blue-600 font-semibold">{{ professional.specialty.name }}</p>
            </div>
          </div>
          <span
            :class="[
              'text-[10px] font-bold px-2.5 py-1 rounded-full uppercase',
              professional.isActive && professional.user.isActive
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-gray-200 text-gray-600',
            ]"
          >
            {{ professional.isActive && professional.user.isActive ? 'Activo' : 'Inactivo' }}
          </span>
        </div>

        <div class="bg-gray-50 rounded-2xl p-4 text-xs space-y-2 text-gray-600">
          <div class="flex justify-between">
            <span>Licencia:</span>
            <span class="font-bold text-gray-900">{{ professional.licenseNumber }}</span>
          </div>
          <div class="flex justify-between">
            <span>Usuario:</span>
            <span class="font-bold text-gray-900">{{ professional.user.username }}</span>
          </div>
          <div class="flex justify-between">
            <span>Correo:</span>
            <span class="font-bold text-gray-900">{{ professional.user.email ?? '—' }}</span>
          </div>
        </div>

        <button
          v-if="props.canManage"
          type="button"
          class="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-2.5 rounded-xl text-xs transition-colors"
          @click="openEdit(professional)"
        >
          Editar profesional
        </button>
      </div>
    </div>

    <ProfessionalFormModal
      :is-open="formOpen"
      :professional="selected"
      @close="formOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
