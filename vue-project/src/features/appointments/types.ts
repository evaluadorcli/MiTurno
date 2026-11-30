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
}

export interface AvailabilitySlots {
  date: string
  slots: AvailabilitySlot[]
}

export interface CreateMyAppointmentPayload {
  patientId: string
  hospitalId: string
  professionalId: string
  startsAt: string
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
