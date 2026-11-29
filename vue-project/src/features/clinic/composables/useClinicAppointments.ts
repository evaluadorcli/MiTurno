import { computed, ref } from 'vue'
import { ApiError } from '@/services/http'
import type { Appointment, AppointmentStatus } from '@/features/appointments/types'
import { STATUS_LABELS } from '@/features/appointments/types'
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/features/appointments/utils/appointment-format'
import { clinicAppointmentsService } from '../services/clinic-appointments.service'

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
  clinic: string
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
    clinic: appointment.hospital.name,
  }
}

export function useClinicAppointments() {
  const appointments = ref<ClinicAppointmentRow[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')

  async function fetchAppointments(): Promise<void> {
    loading.value = true
    error.value = ''

    try {
      const page = await clinicAppointmentsService.list({ limit: 100, order: 'asc' })
      appointments.value = page.items.map(mapAppointment)
      loaded.value = true
    } catch (exception) {
      error.value =
        exception instanceof ApiError
          ? exception.message
          : 'No se pudieron cargar las citas'
    } finally {
      loading.value = false
    }
  }

  async function ensureLoaded(): Promise<void> {
    if (!loaded.value && !loading.value) {
      await fetchAppointments()
    }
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
  }
}
