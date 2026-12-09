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
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
    icon: 'text-slate-500',
    soft: 'bg-slate-50 text-slate-700',
    text: 'text-slate-700',
  },
  info: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
    icon: 'text-sky-600',
    soft: 'bg-sky-50 text-sky-800',
    text: 'text-sky-700',
  },
  warning: {
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
    icon: 'text-amber-600',
    soft: 'bg-amber-50 text-amber-900',
    text: 'text-amber-700',
  },
  success: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
    icon: 'text-emerald-600',
    soft: 'bg-emerald-50 text-emerald-800',
    text: 'text-emerald-700',
  },
  danger: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
    icon: 'text-rose-600',
    soft: 'bg-rose-50 text-rose-800',
    text: 'text-rose-700',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500',
    icon: 'text-violet-600',
    soft: 'bg-violet-50 text-violet-800',
    text: 'text-violet-700',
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
