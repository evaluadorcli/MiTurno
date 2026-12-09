import { apiRequest } from '@/services/http'
import type { Hospital, UpdateHospitalPayload } from '../types'

export const hospitalsService = {
  get(id: string): Promise<Hospital> {
    return apiRequest<Hospital>(`/hospitals/${id}`)
  },

  update(id: string, payload: UpdateHospitalPayload): Promise<Hospital> {
    return apiRequest<Hospital>(`/hospitals/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },
}
