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
        <h2 class="text-xl font-bold text-white sm:text-2xl">Médicos y Personal Clínico</h2>
        <p class="text-sm text-neutral-400">
          {{ activeCount }} profesionales activos en la institución.
        </p>
      </div>
      <button
        v-if="props.canManage"
        type="button"
        class="w-full rounded-xl bg-[#6A5ACD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7c6dd8] sm:w-auto"
        @click="openCreate"
      >
        + Nuevo profesional
      </button>
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="notice"
      class="rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-4 py-3 text-sm font-medium text-[#B8A7FF]"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400">
      Cargando profesionales…
    </div>

    <div
      v-else-if="professionals.length === 0"
      class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400"
    >
      Aún no hay profesionales registrados en la institución.
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 sm:gap-6">
      <div
        v-for="professional in professionals"
        :key="professional.id"
        class="bg-neutral-900 rounded-3xl p-6 shadow-xs border border-[#6A5ACD]/20 flex flex-col justify-between space-y-4"
      >
        <div class="flex items-start justify-between">
          <div class="flex items-center space-x-4">
            <div class="w-12 h-12 rounded-2xl bg-[#6A5ACD]/20 text-[#B8A7FF] font-bold flex items-center justify-center text-base">
              {{ professional.firstName.slice(0, 1) }}{{ professional.lastName.slice(0, 1) }}
            </div>
            <div>
              <h3 class="font-bold text-white text-base">
                Dr(a). {{ professionalFullName(professional) }}
              </h3>
              <p class="text-xs text-[#B8A7FF] font-semibold">{{ professional.specialty.name }}</p>
            </div>
          </div>
          <span
            :class="[
              'text-[10px] font-bold px-2.5 py-1 rounded-full uppercase',
              professional.isActive && professional.user.isActive
                ? 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
                : 'bg-neutral-800 text-neutral-300',
            ]"
          >
            {{ professional.isActive && professional.user.isActive ? 'Activo' : 'Inactivo' }}
          </span>
        </div>

        <div class="bg-neutral-950 rounded-2xl p-4 text-xs space-y-2 text-neutral-300">
          <div class="flex justify-between">
            <span>Licencia:</span>
            <span class="font-bold text-white">{{ professional.licenseNumber }}</span>
          </div>
          <div class="flex justify-between">
            <span>Usuario:</span>
            <span class="font-bold text-white">{{ professional.user.username }}</span>
          </div>
          <div class="flex justify-between">
            <span>Correo:</span>
            <span class="font-bold text-white">{{ professional.user.email ?? '—' }}</span>
          </div>
        </div>

        <button
          v-if="props.canManage"
          type="button"
          class="w-full bg-[#6A5ACD]/15 hover:bg-[#6A5ACD]/20 text-[#B8A7FF] font-semibold py-2.5 rounded-xl text-xs transition-colors"
          @click="openEdit(professional)"
        >
          Editar profesional
        </button>
      </div>
    </div>

    <ProfessionalFormModal
      :open="formOpen"
      :professional="selected"
      @close="formOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
