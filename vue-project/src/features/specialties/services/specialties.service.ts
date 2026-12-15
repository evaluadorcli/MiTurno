import { apiRequest } from '@/services/http'
import type { Specialty } from '../types'

export interface SpecialtiesQuery {
  isActive?: boolean
  hospitalId?: string
  catalog?: boolean
}

export interface CreateSpecialtyPayload {
  name: string
  description?: string
}

export const specialtiesService = {
  list(params: SpecialtiesQuery = {}): Promise<Specialty[]> {
    const search = new URLSearchParams()
    if (params.isActive !== undefined) {
      search.set('isActive', String(params.isActive))
    }
    if (params.hospitalId) {
      search.set('hospitalId', params.hospitalId)
    }
    if (params.catalog) {
      search.set('catalog', 'true')
    }
    const query = search.toString()
    return apiRequest<Specialty[]>(`/specialties${query ? `?${query}` : ''}`)
  },

  create(payload: CreateSpecialtyPayload): Promise<Specialty> {
    return apiRequest<Specialty>('/specialties', {
      method: 'POST',
      body: payload,
    })
  },
}
