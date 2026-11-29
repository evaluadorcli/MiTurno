import { apiRequest } from '@/services/http'
import type {
  Appointment,
  AppointmentsPage,
  AppointmentStatus,
} from '@/features/appointments/types'

export interface ClinicAppointmentsQuery {
  page?: number
  limit?: number
  status?: AppointmentStatus
  from?: string
  to?: string
  search?: string
  order?: 'asc' | 'desc'
}

function buildQuery(params: ClinicAppointmentsQuery): string {
  const search = new URLSearchParams()

  if (params.page) {
    search.set('page', String(params.page))
  }
  if (params.limit) {
    search.set('limit', String(params.limit))
  }
  if (params.status) {
    search.set('status', params.status)
  }
  if (params.from) {
    search.set('from', params.from)
  }
  if (params.to) {
    search.set('to', params.to)
  }
  if (params.search) {
    search.set('search', params.search)
  }
  if (params.order) {
    search.set('order', params.order)
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

export const clinicAppointmentsService = {
  list(params: ClinicAppointmentsQuery = {}): Promise<AppointmentsPage> {
    return apiRequest<AppointmentsPage>(`/appointments${buildQuery(params)}`)
  },

  get(id: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}`)
  },
}
