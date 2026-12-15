<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconPlus from '~icons/mdi/plus'
import { ApiError } from '@/services/http'
import { useAuth } from '@/features/auth/composables/useAuth'
import { specialtiesService } from '@/features/specialties/services/specialties.service'
import type { Specialty } from '@/features/specialties/types'

const { user } = useAuth()

const specialties = ref<Specialty[]>([])
const loading = ref(false)
const error = ref('')
const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')

const createForm = reactive({
  name: '',
  description: '',
})

const hospitalId = computed(() => user.value?.hospitalId ?? null)
const canManage = computed(
  () => user.value?.role === 'SUPER_ADMIN' || user.value?.role === 'INSTITUTION_ADMIN',
)
const activeCount = computed(() => specialties.value.filter((item) => item.isActive).length)

function sortSpecialties(): void {
  specialties.value = [...specialties.value].sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  )
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    specialties.value = await specialtiesService.list({
      catalog: true,
      ...(hospitalId.value ? { hospitalId: hospitalId.value } : {}),
    })
    sortSpecialties()
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las especialidades'
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  createForm.name = ''
  createForm.description = ''
  createError.value = ''
  showCreate.value = true
}

function closeCreate(): void {
  if (creating.value) {
    return
  }
  showCreate.value = false
}

async function createSpecialty(): Promise<void> {
  const name = createForm.name.trim()
  if (name.length < 2) {
    createError.value = 'Escribe el nombre de la especialidad.'
    return
  }

  creating.value = true
  createError.value = ''

  try {
    const created = await specialtiesService.create({
      name,
      description: createForm.description.trim() || undefined,
    })
    specialties.value = [...specialties.value, created]
    sortSpecialties()
    showCreate.value = false
  } catch (exception) {
    createError.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudo crear la especialidad'
  } finally {
    creating.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="max-w-5xl space-y-6 pb-12">
    <AppPageHeader
      eyebrow="Clínica"
      title="Especialidades"
      description="Catálogo de áreas médicas disponibles para asignar a los profesionales."
    >
      <template #actions>
        <span class="text-xs font-semibold text-neutral-500">{{ activeCount }} activas</span>
        <button v-if="canManage" type="button" class="app-btn-primary" @click="openCreate">
          <IconPlus class="h-4 w-4" />
          Nueva especialidad
        </button>
      </template>
    </AppPageHeader>

    <div
      v-if="error"
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="loading"
      class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-6 text-center text-sm text-neutral-400 sm:p-8"
    >
      Cargando especialidades…
    </div>

    <div
      v-else-if="specialties.length === 0"
      class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-6 text-center sm:p-8"
    >
      <p class="text-sm text-neutral-400">No hay especialidades registradas.</p>
      <button v-if="canManage" type="button" class="app-btn-primary mt-4" @click="openCreate">
        <IconPlus class="h-4 w-4" />
        Crear la primera especialidad
      </button>
    </div>

    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
      <div
        v-for="specialty in specialties"
        :key="specialty.id"
        class="flex items-start justify-between gap-4 rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4"
      >
        <div class="min-w-0">
          <p class="truncate font-bold text-white">{{ specialty.name }}</p>
          <p v-if="specialty.description" class="mt-0.5 text-xs leading-relaxed text-neutral-400">
            {{ specialty.description }}
          </p>
          <p class="mt-1 text-xs text-neutral-500">
            {{ specialty.professionalCount }} médicos asignados
          </p>
        </div>
        <span
          :class="[
            'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
            specialty.isActive
              ? 'bg-[#6A5ACD]/20 text-[#B8A7FF]'
              : 'bg-neutral-800 text-neutral-300',
          ]"
        >
          {{ specialty.isActive ? 'Activa' : 'Inactiva' }}
        </span>
      </div>
    </div>

    <AppModal
      :open="showCreate"
      title="Nueva especialidad"
      description="Se agregará al catálogo y estará disponible para asignarla a un profesional."
      size="sm"
      @close="closeCreate"
    >
      <form id="specialty-create-form" class="space-y-4" @submit.prevent="createSpecialty">
        <div>
          <label for="specialty-name" class="app-label">Nombre *</label>
          <input
            id="specialty-name"
            v-model="createForm.name"
            type="text"
            required
            minlength="2"
            maxlength="100"
            class="app-input"
            placeholder="Ej. Cardiología"
          />
        </div>
        <div>
          <label for="specialty-description" class="app-label">Descripción</label>
          <textarea
            id="specialty-description"
            v-model="createForm.description"
            rows="3"
            maxlength="500"
            class="app-input resize-none"
            placeholder="Opcional"
          />
        </div>
        <p v-if="createError" class="text-sm font-medium text-rose-400" role="alert">
          {{ createError }}
        </p>
      </form>

      <template #footer>
        <button type="button" class="app-btn-secondary" :disabled="creating" @click="closeCreate">
          Cancelar
        </button>
        <button
          type="submit"
          form="specialty-create-form"
          class="app-btn-primary"
          :disabled="creating"
        >
          {{ creating ? 'Creando…' : 'Crear especialidad' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
