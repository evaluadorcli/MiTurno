<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ApiError } from '@/services/http'
import { professionalsService } from '@/features/professionals/services/professionals.service'
import type { Professional } from '@/features/professionals/types'
import { professionalFullName } from '@/features/professionals/types'
import ProfessionalFormModal from '@/features/professionals/components/ProfessionalFormModal.vue'
import AppEmptyState from '@/components/ui/AppEmptyState.vue'
import AppPageHeader from '@/components/ui/AppPageHeader.vue'
import IconAccountOutline from '~icons/mdi/account-outline'
import IconCardAccountDetailsOutline from '~icons/mdi/card-account-details-outline'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconPencilOutline from '~icons/mdi/pencil-outline'
import IconStethoscope from '~icons/mdi/stethoscope'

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
    <AppPageHeader
      eyebrow="Clínica"
      title="Médicos y personal"
      :description="`${activeCount} profesionales activos en la institución.`"
    >
      <template #actions>
        <button
          v-if="props.canManage"
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6A5ACD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c6dd8] sm:w-auto"
          @click="openCreate"
        >
          Nuevo profesional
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
      v-if="notice"
      class="rounded-xl border border-[#6A5ACD]/30 bg-[#6A5ACD]/15 px-4 py-3 text-sm font-medium text-[#B8A7FF]"
      role="status"
    >
      {{ notice }}
    </div>

    <div v-if="loading" class="bg-neutral-900 p-6 sm:p-8 rounded-3xl border border-[#6A5ACD]/20 text-center text-sm text-neutral-400">
      Cargando profesionales…
    </div>

    <AppEmptyState
      v-else-if="professionals.length === 0"
      title="Sin profesionales"
      description="Aún no hay profesionales registrados en la institución."
      :icon="IconStethoscope"
    />

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 sm:gap-5">
      <article
        v-for="professional in professionals"
        :key="professional.id"
        class="flex flex-col rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-4 transition-colors hover:border-[#6A5ACD]/40"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD]/20 text-base font-bold text-[#B8A7FF]">
            {{ professional.firstName.slice(0, 1) }}{{ professional.lastName.slice(0, 1) }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="truncate text-base font-bold text-white">
                {{ professionalFullName(professional) }}
              </h3>
              <span
                :class="[
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                  professional.isActive && professional.user.isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-neutral-800 text-neutral-400',
                ]"
              >
                <span
                  :class="[
                    'h-1.5 w-1.5 rounded-full',
                    professional.isActive && professional.user.isActive
                      ? 'bg-emerald-400'
                      : 'bg-neutral-500',
                  ]"
                />
                {{ professional.isActive && professional.user.isActive ? 'Activo' : 'Inactivo' }}
              </span>
            </div>
            <p class="mt-0.5 truncate text-xs font-semibold text-[#B8A7FF]">
              {{ professional.specialty.name }}
            </p>
          </div>
        </div>

        <dl class="mt-3 space-y-2 rounded-xl bg-neutral-950/60 p-3.5 text-xs">
          <div class="flex items-center gap-2">
            <IconCardAccountDetailsOutline class="h-4 w-4 shrink-0 text-neutral-500" />
            <dt class="text-neutral-500">Licencia</dt>
            <dd class="ml-auto min-w-0 truncate font-semibold text-neutral-200">
              {{ professional.licenseNumber }}
            </dd>
          </div>
          <div class="flex items-center gap-2">
            <IconAccountOutline class="h-4 w-4 shrink-0 text-neutral-500" />
            <dt class="text-neutral-500">Usuario</dt>
            <dd class="ml-auto min-w-0 truncate font-semibold text-neutral-200">
              {{ professional.user.username }}
            </dd>
          </div>
          <div class="flex items-center gap-2">
            <IconEmailOutline class="h-4 w-4 shrink-0 text-neutral-500" />
            <dt class="text-neutral-500">Correo</dt>
            <dd class="ml-auto min-w-0 truncate font-semibold text-neutral-200">
              {{ professional.user.email ?? '—' }}
            </dd>
          </div>
        </dl>

        <button
          v-if="props.canManage"
          type="button"
          class="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#6A5ACD]/40 px-3 py-2.5 text-xs font-semibold text-[#B8A7FF] transition-colors hover:bg-[#6A5ACD]/10"
          @click="openEdit(professional)"
        >
          <IconPencilOutline class="h-4 w-4" />
          Editar profesional
        </button>
      </article>
    </div>

    <ProfessionalFormModal
      :open="formOpen"
      :professional="selected"
      @close="formOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
