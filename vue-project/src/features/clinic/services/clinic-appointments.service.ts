import { apiRequest } from '@/services/http'
import type {
  Appointment,
  AppointmentStatus,
  AppointmentSummaryEntry,
  AppointmentsPage,
  AvailabilityResponse,
  CreateAppointmentPayload,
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

export interface ClinicAvailabilityQuery {
  professionalId: string
  date: string
  hospitalId?: string
}

export interface ClinicSummaryQuery {
  from?: string
  to?: string
}

export const clinicAppointmentsService = {
  list(params: ClinicAppointmentsQuery = {}): Promise<AppointmentsPage> {
    return apiRequest<AppointmentsPage>(`/appointments${buildQuery(params)}`)
  },

  summary(params: ClinicSummaryQuery = {}): Promise<AppointmentSummaryEntry[]> {
    const search = new URLSearchParams()
    if (params.from) {
      search.set('from', params.from)
    }
    if (params.to) {
      search.set('to', params.to)
    }
    const query = search.toString()
    return apiRequest<AppointmentSummaryEntry[]>(
      `/appointments/summary${query ? `?${query}` : ''}`,
    )
  },

  get(id: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}`)
  },

  availability(params: ClinicAvailabilityQuery): Promise<AvailabilityResponse> {
    const search = new URLSearchParams({
      professionalId: params.professionalId,
      date: params.date,
    })
    if (params.hospitalId) {
      search.set('hospitalId', params.hospitalId)
    }
    return apiRequest<AvailabilityResponse>(`/appointments/availability?${search.toString()}`)
  },

  create(payload: CreateAppointmentPayload): Promise<Appointment> {
    return apiRequest<Appointment>('/appointments', {
      method: 'POST',
      body: payload,
    })
  },

  updateStatus(
    id: string,
    status: AppointmentStatus,
    comment?: string,
  ): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}`, {
      method: 'PATCH',
      body: { status, comment },
    })
  },

  cancel(id: string, cancellationReason?: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}/cancel`, {
      method: 'POST',
      body: { cancellationReason },
    })
  },

  reschedule(id: string, startsAt: string, endsAt: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}/reschedule`, {
      method: 'POST',
      body: { startsAt, endsAt },
    })
  },

  notifyReschedule(id: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${id}/notify-reschedule`, {
      method: 'POST',
    })
  },
}
