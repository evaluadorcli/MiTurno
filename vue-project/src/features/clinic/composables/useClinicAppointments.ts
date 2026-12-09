import { computed, ref } from 'vue'
import { ApiError } from '@/services/http'
import { roleLabel } from '@/features/auth/portal'
import type {
  Appointment,
  AppointmentHistoryEntry,
  AppointmentStatus,
} from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/features/appointments/utils/appointment-format'
import {
  clinicAppointmentsService,
  type ClinicAppointmentsQuery,
} from '../services/clinic-appointments.service'

export interface ClinicAppointmentRow {
  id: string
  code: string
  date: string
  dateKey: string
  time: string
  patientName: string
  doctor: string
  specialty: string
  consultorio: string
  type: string
  status: string
  statusCode: AppointmentStatus
  startsAt: string
  endsAt: string
  reason: string | null
  cancellationReason: string | null
  clinic: string
  createdByName: string
  createdByRole: string
  createdAt: string
  history: AppointmentHistoryEntry[]
  allowedTransitions: AppointmentStatus[]
}

function dateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso))

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function todayDateKey(): string {
  return dateKey(new Date().toISOString())
}

function mapAppointment(appointment: Appointment): ClinicAppointmentRow {
  return {
    id: appointment.id,
    code: appointment.id.slice(-8).toUpperCase(),
    date: formatAppointmentDate(appointment.startsAt),
    dateKey: dateKey(appointment.startsAt),
    time: formatAppointmentTime(appointment.startsAt),
    patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`.trim(),
    doctor: `Dr(a). ${appointment.professional.firstName} ${appointment.professional.lastName}`.trim(),
    specialty: appointment.professional.specialty?.name ?? 'Consulta médica',
    consultorio: '—',
    type: '—',
    status: STATUS_LABELS[appointment.status] ?? appointment.status,
    statusCode: appointment.status,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    reason: appointment.reason,
    cancellationReason: appointment.cancellationReason,
    clinic: appointment.hospital.name,
    createdByName: appointment.createdBy?.username ?? 'Sistema',
    createdByRole: roleLabel(appointment.createdBy?.role?.name),
    createdAt: appointment.createdAt,
    history: appointment.history ?? [],
    allowedTransitions: appointment.allowedTransitions ?? [],
  }
}

function errorMessage(exception: unknown): string {
  if (exception instanceof ApiError) {
    return exception.message
  }
  return 'No se pudieron cargar las citas'
}

export function useClinicAppointments() {
  const appointments = ref<ClinicAppointmentRow[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')

  function sortAppointments(): void {
    appointments.value = [...appointments.value].sort(
      (left, right) =>
        new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
    )
  }

  function replace(appointment: ClinicAppointmentRow): void {
    const index = appointments.value.findIndex((item) => item.id === appointment.id)
    if (index >= 0) {
      appointments.value[index] = appointment
    } else {
      appointments.value = [appointment, ...appointments.value]
    }
    sortAppointments()
  }

  async function fetchAppointments(
    query: ClinicAppointmentsQuery = { limit: 100, order: 'asc' },
  ): Promise<void> {
    loading.value = true
    error.value = ''

    try {
      const page = await clinicAppointmentsService.list(query)
      appointments.value = page.items.map(mapAppointment)
      loaded.value = true
    } catch (exception) {
      error.value = errorMessage(exception)
    } finally {
      loading.value = false
    }
  }

  async function ensureLoaded(): Promise<void> {
    if (!loaded.value && !loading.value) {
      await fetchAppointments()
    }
  }

  async function fetchDetail(id: string): Promise<ClinicAppointmentRow> {
    return mapAppointment(await clinicAppointmentsService.get(id))
  }

  function addAppointment(appointment: Appointment): ClinicAppointmentRow {
    const row = mapAppointment(appointment)
    replace(row)
    return row
  }

  async function updateStatus(
    id: string,
    status: AppointmentStatus,
    comment?: string,
  ): Promise<ClinicAppointmentRow> {
    const row = mapAppointment(
      await clinicAppointmentsService.updateStatus(id, status, comment),
    )
    replace(row)
    return row
  }

  async function cancel(
    id: string,
    cancellationReason?: string,
  ): Promise<ClinicAppointmentRow> {
    const row = mapAppointment(
      await clinicAppointmentsService.cancel(id, cancellationReason),
    )
    replace(row)
    return row
  }

  async function reschedule(
    id: string,
    startsAt: string,
    endsAt: string,
  ): Promise<ClinicAppointmentRow> {
    const row = mapAppointment(
      await clinicAppointmentsService.reschedule(id, startsAt, endsAt),
    )
    replace(row)
    return row
  }

  async function notifyReschedule(id: string): Promise<ClinicAppointmentRow> {
    const row = mapAppointment(await clinicAppointmentsService.notifyReschedule(id))
    replace(row)
    return row
  }

  const todayAppointments = computed(() => {
    const key = todayDateKey()
    return appointments.value.filter((appointment) => appointment.dateKey === key)
  })

  return {
    appointments,
    todayAppointments,
    loading,
    loaded,
    error,
    fetchAppointments,
    ensureLoaded,
    fetchDetail,
    addAppointment,
    updateStatus,
    cancel,
    reschedule,
    notifyReschedule,
  }
}
