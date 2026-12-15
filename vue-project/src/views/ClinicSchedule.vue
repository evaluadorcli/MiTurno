<script setup lang="ts">
import { computed } from 'vue'
import { useAuth } from '@/features/auth/composables/useAuth'
import ClinicScheduleSettings from '@/features/schedules/components/ClinicScheduleSettings.vue'

const props = withDefaults(
  defineProps<{
    canManage?: boolean
  }>(),
  { canManage: false },
)

const { user } = useAuth()

const hospitalId = computed(() => user.value?.hospitalId ?? null)
</script>

<template>
  <div class="max-w-5xl space-y-6 pb-12">
    <div>
      <h2 class="text-xl font-bold text-white sm:text-2xl">Horarios</h2>
      <p class="text-sm text-neutral-400">Turnos de atención por profesional.</p>
    </div>

    <ClinicScheduleSettings :can-manage="props.canManage" :hospital-id="hospitalId" />
  </div>
</template>
