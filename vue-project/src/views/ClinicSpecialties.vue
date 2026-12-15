<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ApiError } from '@/services/http'
import { useAuth } from '@/features/auth/composables/useAuth'
import { specialtiesService } from '@/features/specialties/services/specialties.service'
import type { Specialty } from '@/features/specialties/types'

const { user } = useAuth()

const specialties = ref<Specialty[]>([])
const loading = ref(false)
const error = ref('')

const hospitalId = computed(() => user.value?.hospitalId ?? null)
const activeCount = computed(() => specialties.value.filter((item) => item.isActive).length)

async function load(): Promise<void> {
  if (!hospitalId.value) {
    error.value = 'Tu usuario no tiene una clínica asignada.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    specialties.value = await specialtiesService.list({ hospitalId: hospitalId.value })
  } catch (exception) {
    error.value =
      exception instanceof ApiError
        ? exception.message
        : 'No se pudieron cargar las especialidades'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="max-w-5xl space-y-6 pb-12">
    <div class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 class="text-xl font-bold text-white sm:text-2xl">Especialidades</h2>
        <p class="text-sm text-neutral-400">Áreas médicas de la clínica.</p>
      </div>
      <span class="text-xs font-semibold text-neutral-500">{{ activeCount }} activas</span>
    </div>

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
      class="rounded-3xl border border-[#6A5ACD]/20 bg-neutral-900 p-6 text-center text-sm text-neutral-400 sm:p-8"
    >
      No hay especialidades registradas.
    </div>

    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
      <div
        v-for="specialty in specialties"
        :key="specialty.id"
        class="flex items-center justify-between rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4"
      >
        <div class="min-w-0">
          <p class="truncate font-bold text-white">{{ specialty.name }}</p>
          <p class="text-xs text-neutral-400">{{ specialty.professionalCount }} médicos asignados</p>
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
  </div>
</template>
