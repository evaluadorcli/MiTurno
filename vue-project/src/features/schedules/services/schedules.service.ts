import { apiRequest } from '@/services/http'
import type {
  CreateSchedulePayload,
  Schedule,
  SchedulesPage,
  UpdateSchedulePayload,
} from '../types'

export interface SchedulesQuery {
  page?: number
  limit?: number
  professionalId?: string
  hospitalId?: string
  dayOfWeek?: number
  isActive?: boolean
}

export const schedulesService = {
  list(params: SchedulesQuery = {}): Promise<SchedulesPage> {
    const search = new URLSearchParams()
    if (params.page) {
      search.set('page', String(params.page))
    }
    if (params.limit) {
      search.set('limit', String(params.limit))
    }
    if (params.professionalId) {
      search.set('professionalId', params.professionalId)
    }
    if (params.hospitalId) {
      search.set('hospitalId', params.hospitalId)
    }
    if (params.dayOfWeek) {
      search.set('dayOfWeek', String(params.dayOfWeek))
    }
    if (params.isActive !== undefined) {
      search.set('isActive', String(params.isActive))
    }
    const query = search.toString()
    return apiRequest<SchedulesPage>(`/schedules${query ? `?${query}` : ''}`)
  },

  create(payload: CreateSchedulePayload): Promise<Schedule> {
    return apiRequest<Schedule>('/schedules', {
      method: 'POST',
      body: payload,
    })
  },

  update(id: string, payload: UpdateSchedulePayload): Promise<Schedule> {
    return apiRequest<Schedule>(`/schedules/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },
}
