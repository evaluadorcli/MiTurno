import { apiRequest } from '@/services/http'
import type { Appointment, AppointmentsPage, AppointmentScope } from '../types'

interface ListMineParams {
  scope?: AppointmentScope
  page?: number
  limit?: number
}

function buildQuery(params: ListMineParams): string {
  const search = new URLSearchParams()
  if (params.scope) {
    search.set('scope', params.scope)
  }
  if (params.page) {
    search.set('page', String(params.page))
  }
  if (params.limit) {
    search.set('limit', String(params.limit))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const appointmentsService = {
  listMine(params: ListMineParams = {}): Promise<AppointmentsPage> {
    return apiRequest<AppointmentsPage>(`/appointments/me${buildQuery(params)}`)
  },

  getMine(id: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/me/${id}`)
  },

  cancel(id: string, cancellationReason?: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/me/${id}/cancel`, {
      method: 'POST',
      body: { cancellationReason },
    })
  },

  reschedule(id: string, startsAt: string, endsAt: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/me/${id}/reschedule`, {
      method: 'POST',
      body: { startsAt, endsAt },
    })
  },

  notifyReschedule(id: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/me/${id}/notify-reschedule`, {
      method: 'POST',
    })
  },
}
