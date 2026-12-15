<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import type {
  AppointmentHistoryEntry,
  AppointmentStatus,
} from '@/features/appointments/types'
import {
  APPOINTMENT_STATUS_META,
  STATUS_TONE_CLASSES,
  statusLabel,
} from '@/features/appointments/utils/appointment-status'
import { formatAppointmentDateTime } from '@/features/appointments/utils/appointment-format'
import { roleLabel } from '@/features/auth/portal'
import IconCalendarPlus from '~icons/mdi/calendar-plus'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconAccountCheck from '~icons/mdi/account-check'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconCheckCircle from '~icons/mdi/check-circle'
import IconCloseCircle from '~icons/mdi/close-circle'
import IconAccountCancel from '~icons/mdi/account-cancel'
import IconHistory from '~icons/mdi/history'

const props = withDefaults(
  defineProps<{
    entries: AppointmentHistoryEntry[]
    clinic?: boolean
  }>(),
  { clinic: false },
)

interface TimelineItem {
  entry: AppointmentHistoryEntry
  title: string
  description: string
  icon: Component
  tone: string
}

const icons: Partial<Record<AppointmentStatus, Component>> = {
  CONFIRMED: IconAccountCheck,
  IN_PROGRESS: IconStethoscope,
  COMPLETED: IconCheckCircle,
  CANCELLED: IconCloseCircle,
  NO_SHOW: IconAccountCancel,
}

function parseReschedule(comment: string | null): string {
  if (!comment) {
    return ''
  }

  const match = comment.match(/de (\S+) a (\S+)/i)
  if (!match) {
    return comment
  }

  const from = new Date(match[1])
  const to = new Date(match[2])
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return comment
  }

  return `Antes: ${formatAppointmentDateTime(from.toISOString())} · Ahora: ${formatAppointmentDateTime(to.toISOString())}`
}

const items = computed<TimelineItem[]>(() =>
  [...props.entries]
    .sort(
      (left, right) =>
        new Date(left.changedAt).getTime() - new Date(right.changedAt).getTime(),
    )
    .map((entry) => {
      const isCreated = entry.previousStatus === null
      const isReschedule =
        entry.previousStatus !== null && entry.previousStatus === entry.newStatus
      const meta = APPOINTMENT_STATUS_META[entry.newStatus]
      const tone = STATUS_TONE_CLASSES[meta.tone]

      if (isCreated) {
        return {
          entry,
          title: 'Cita creada',
          description: entry.comment || `Estado inicial: ${statusLabel(entry.newStatus)}`,
          icon: IconCalendarPlus,
          tone: tone.icon,
        }
      }

      if (isReschedule) {
        return {
          entry,
          title: entry.comment?.toLowerCase().includes('notificó')
            ? 'Aviso de reagendamiento'
            : 'Reprogramación',
          description: parseReschedule(entry.comment),
          icon: IconCalendarClock,
          tone: 'text-amber-400',
        }
      }

      const previousLabel = entry.previousStatus
        ? statusLabel(entry.previousStatus, props.clinic)
        : 'Inicio'

      return {
        entry,
        title: `${previousLabel} → ${statusLabel(entry.newStatus, props.clinic)}`,
        description: entry.comment || meta.description,
        icon: icons[entry.newStatus] ?? IconHistory,
        tone: tone.icon,
      }
    }),
)
</script>

<template>
  <div v-if="items.length" class="space-y-0">
    <article
      v-for="(item, index) in items"
      :key="item.entry.id"
      class="relative flex gap-3 pb-5 last:pb-0"
    >
      <div class="flex flex-col items-center">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-950 ring-1 ring-[#6A5ACD]/30"
        >
          <component :is="item.icon" class="h-5 w-5" :class="item.tone" />
        </div>
        <div
          v-if="index < items.length - 1"
          class="mt-1 w-px flex-1 bg-white/10"
          aria-hidden="true"
        />
      </div>

      <div class="min-w-0 flex-1 pt-0.5">
        <div class="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm font-semibold text-white">{{ item.title }}</p>
          <p class="text-xs text-neutral-500">
            {{ formatAppointmentDateTime(item.entry.changedAt) }}
          </p>
        </div>
        <p v-if="item.description" class="mt-0.5 text-xs leading-relaxed text-neutral-400">
          {{ item.description }}
        </p>
        <p class="mt-1 text-[11px] font-medium text-neutral-500">
          {{ item.entry.changedBy.username }}
          · {{ roleLabel(item.entry.changedBy.role.name) }}
        </p>
      </div>
    </article>
  </div>

  <p v-else class="text-sm text-neutral-400">
    Aún no hay actividad registrada para esta cita.
  </p>
</template>
