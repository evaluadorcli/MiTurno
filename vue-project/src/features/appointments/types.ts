export type AppointmentStatus =
  | 'PENDING'
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

export type AppointmentScope = 'upcoming' | 'past' | 'all'

export interface AppointmentPatient {
  id: string
  firstName: string
  lastName: string
}

export interface AppointmentProfessional {
  id: string
  firstName: string
  lastName: string
  specialty: {
    id: string
    name: string
  } | null
}

export interface AppointmentHospital {
  id: string
  name: string
}

export interface AppointmentUser {
  id: string
  username: string
  role: {
    name: string
  }
}

export interface AppointmentHistoryEntry {
  id: string
  appointmentId: string
  previousStatus: AppointmentStatus | null
  newStatus: AppointmentStatus
  comment: string | null
  changedAt: string
  changedBy: AppointmentUser
}

export interface Appointment {
  id: string
  patientId: string
  professionalId: string
  hospitalId: string
  startsAt: string
  endsAt: string
  status: AppointmentStatus
  reason: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
  patient: AppointmentPatient
  professional: AppointmentProfessional
  hospital: AppointmentHospital
  createdBy: AppointmentUser
  history?: AppointmentHistoryEntry[]
  allowedTransitions?: AppointmentStatus[]
}

export interface AppointmentsPage {
  items: Appointment[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface AppointmentSummaryEntry {
  status: AppointmentStatus
  count: number
}

export interface AvailabilityHospital {
  id: string
  name: string
  code: string
  address: string
  phone: string | null
  professionalsCount: number
}

export interface AvailabilityProfessional {
  id: string
  firstName: string
  lastName: string
  specialty: {
    id: string
    name: string
  }
}

export interface AvailabilitySlot {
  startsAt: string
  endsAt: string
  durationMinutes?: number
}

export interface AvailabilitySlots {
  date: string
  slots: AvailabilitySlot[]
}

export interface AvailabilityResponse {
  date: string
  professionalId: string
  hospitalId: string
  slots: AvailabilitySlot[]
}

export interface CreateMyAppointmentPayload {
  patientId: string
  hospitalId: string
  professionalId: string
  startsAt: string
  reason?: string
}

export interface CreateAppointmentPayload {
  patientId: string
  professionalId: string
  hospitalId?: string
  startsAt: string
  endsAt: string
  status?: 'PENDING' | 'SCHEDULED' | 'CONFIRMED'
  reason?: string
}

export const ACTIVE_STATUSES: AppointmentStatus[] = [
  'PENDING',
  'SCHEDULED',
  'CONFIRMED',
  'IN_PROGRESS',
]

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'Pendiente',
  SCHEDULED: 'Programada',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'En consulta',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
}
