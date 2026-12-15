import type { AppointmentStatus } from '../types'

export type AppointmentTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'violet'

export interface AppointmentStatusMeta {
  label: string
  clinicLabel: string
  description: string
  tone: AppointmentTone
  active: boolean
  closed: boolean
}

export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, AppointmentStatusMeta> = {
  PENDING: {
    label: 'Pendiente',
    clinicLabel: 'Por confirmar llegada',
    description: 'La cita está pendiente de confirmación.',
    tone: 'warning',
    active: true,
    closed: false,
  },
  SCHEDULED: {
    label: 'Programada',
    clinicLabel: 'Por confirmar llegada',
    description: 'La cita está programada y el paciente aún no ha llegado.',
    tone: 'info',
    active: true,
    closed: false,
  },
  CONFIRMED: {
    label: 'Confirmada',
    clinicLabel: 'En espera',
    description: 'La llegada del paciente fue confirmada; está en espera.',
    tone: 'info',
    active: true,
    closed: false,
  },
  IN_PROGRESS: {
    label: 'En consulta',
    clinicLabel: 'En consulta',
    description: 'La consulta está en curso.',
    tone: 'violet',
    active: true,
    closed: false,
  },
  COMPLETED: {
    label: 'Completada',
    clinicLabel: 'Completada',
    description: 'La consulta finalizó correctamente.',
    tone: 'success',
    active: false,
    closed: true,
  },
  CANCELLED: {
    label: 'Cancelada',
    clinicLabel: 'Cancelada',
    description: 'La cita fue cancelada.',
    tone: 'danger',
    active: false,
    closed: true,
  },
  NO_SHOW: {
    label: 'No asistió',
    clinicLabel: 'No asistió',
    description: 'El paciente no llegó a la cita.',
    tone: 'danger',
    active: false,
    closed: true,
  },
}

export const STATUS_TONE_CLASSES: Record<
  AppointmentTone,
  { badge: string; dot: string; icon: string; soft: string; text: string }
> = {
  neutral: {
    badge: 'bg-white/5 text-neutral-300 ring-white/10',
    dot: 'bg-neutral-500',
    icon: 'text-neutral-400',
    soft: 'bg-white/5 text-neutral-300',
    text: 'text-neutral-300',
  },
  info: {
    badge: 'bg-sky-500/10 text-sky-300 ring-sky-500/30',
    dot: 'bg-sky-400',
    icon: 'text-sky-300',
    soft: 'bg-sky-500/10 text-sky-300',
    text: 'text-sky-300',
  },
  warning: {
    badge: 'bg-amber-500/10 text-amber-300 ring-amber-500/30',
    dot: 'bg-amber-400',
    icon: 'text-amber-300',
    soft: 'bg-amber-500/10 text-amber-300',
    text: 'text-amber-300',
  },
  success: {
    badge: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30',
    dot: 'bg-emerald-400',
    icon: 'text-emerald-300',
    soft: 'bg-emerald-500/10 text-emerald-300',
    text: 'text-emerald-300',
  },
  danger: {
    badge: 'bg-rose-500/10 text-rose-300 ring-rose-500/30',
    dot: 'bg-rose-400',
    icon: 'text-rose-300',
    soft: 'bg-rose-500/10 text-rose-300',
    text: 'text-rose-300',
  },
  violet: {
    badge: 'bg-violet-500/10 text-violet-300 ring-violet-500/30',
    dot: 'bg-violet-400',
    icon: 'text-violet-300',
    soft: 'bg-violet-500/10 text-violet-300',
    text: 'text-violet-300',
  },
}

export const PRIMARY_TRANSITION: Partial<Record<AppointmentStatus, AppointmentStatus>> = {
  PENDING: 'CONFIRMED',
  SCHEDULED: 'CONFIRMED',
  CONFIRMED: 'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
}

export const SECONDARY_TRANSITION: Partial<Record<AppointmentStatus, AppointmentStatus>> = {
  PENDING: 'SCHEDULED',
  SCHEDULED: 'NO_SHOW',
  CONFIRMED: 'NO_SHOW',
  IN_PROGRESS: 'NO_SHOW',
}

export const TRANSITION_LABELS: Partial<
  Record<AppointmentStatus, Partial<Record<AppointmentStatus, string>>>
> = {
  PENDING: {
    SCHEDULED: 'Programar cita',
    CONFIRMED: 'Confirmar llegada',
  },
  SCHEDULED: {
    CONFIRMED: 'Confirmar llegada',
    NO_SHOW: 'Marcar no asistió',
  },
  CONFIRMED: {
    IN_PROGRESS: 'Iniciar consulta',
    NO_SHOW: 'Marcar no asistió',
  },
  IN_PROGRESS: {
    COMPLETED: 'Finalizar consulta',
    NO_SHOW: 'Marcar no asistió',
  },
}

export function statusLabel(status: AppointmentStatus, clinic = false): string {
  const meta = APPOINTMENT_STATUS_META[status]
  return clinic ? meta.clinicLabel : meta.label
}

export function transitionLabel(
  from: AppointmentStatus,
  to: AppointmentStatus,
): string {
  return TRANSITION_LABELS[from]?.[to] ?? statusLabel(to, true)
}
