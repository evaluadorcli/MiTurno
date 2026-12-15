import type { Appointment } from '../types'
import { STATUS_LABELS } from '../types'

const DATE_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const TIME_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  weekday: 'short',
})

const DAY_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
})

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  month: 'short',
})

const YEAR_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  year: 'numeric',
})

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

export interface AppointmentDateParts {
  weekday: string
  day: string
  month: string
  year: string
}

export interface AppointmentView {
  id: string
  specialty: string
  doctor: string
  date: string
  time: string
  clinic: string
  status: string
  statusCode: Appointment['status']
  type: string
  reason: string | null
  startsAt: string
  endsAt: string
}

export function appointmentDateParts(iso: string): AppointmentDateParts {
  const date = new Date(iso)
  const weekday = WEEKDAY_FORMATTER.format(date).replace('.', '')

  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    day: DAY_FORMATTER.format(date),
    month: MONTH_FORMATTER.format(date).replace('.', '').toUpperCase(),
    year: YEAR_FORMATTER.format(date),
  }
}

export function formatAppointmentDate(iso: string): string {
  return DATE_FORMATTER.format(new Date(iso))
}

export function formatAppointmentTime(iso: string): string {
  return TIME_FORMATTER.format(new Date(iso))
}

export function formatAppointmentDateTime(iso: string): string {
  return DATE_TIME_FORMATTER.format(new Date(iso))
}

export function toAppointmentView(appointment: Appointment): AppointmentView {
  const specialty = appointment.professional.specialty?.name ?? 'Consulta médica'
  const doctor = `Dr(a). ${appointment.professional.firstName} ${appointment.professional.lastName}`

  return {
    id: appointment.id,
    specialty,
    doctor,
    date: formatAppointmentDate(appointment.startsAt),
    time: formatAppointmentTime(appointment.startsAt),
    clinic: appointment.hospital.name,
    status: STATUS_LABELS[appointment.status] ?? appointment.status,
    statusCode: appointment.status,
    type: 'Presencial',
    reason: appointment.reason,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
  }
}

export function toManaguaInputValue(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`
}

export function managuaInputToIso(value: string): string {
  return new Date(`${value}:00-06:00`).toISOString()
}

export function appointmentDurationMinutes(appointment: Pick<Appointment, 'startsAt' | 'endsAt'>): number {
  const startsAt = new Date(appointment.startsAt).getTime()
  const endsAt = new Date(appointment.endsAt).getTime()
  return Math.max(15, Math.round((endsAt - startsAt) / 60_000))
}

export function addMinutesToInputValue(value: string, minutes: number): string {
  const [date, time] = value.split('T')
  const [hour, minute] = time.split(':').map(Number)
  const total = hour * 60 + minute + minutes
  const dayOffset = Math.floor(total / (24 * 60))
  const remaining = ((total % (24 * 60)) + 24 * 60) % (24 * 60)
  const nextHour = Math.floor(remaining / 60)
  const nextMinute = remaining % 60

  const base = new Date(`${date}T00:00:00`)
  base.setDate(base.getDate() + dayOffset)

  const pad = (number: number): string => String(number).padStart(2, '0')
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(nextHour)}:${pad(nextMinute)}`
}
