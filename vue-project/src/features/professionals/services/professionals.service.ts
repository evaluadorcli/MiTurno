import { apiRequest } from '@/services/http'
import type {
  CreateProfessionalPayload,
  Professional,
  ProfessionalsPage,
  UpdateProfessionalPayload,
} from '../types'

export interface ProfessionalsQuery {
  page?: number
  limit?: number
  search?: string
  specialtyId?: string
  hospitalId?: string
  isActive?: boolean
}

function buildQuery(params: ProfessionalsQuery): string {
  const search = new URLSearchParams()

  if (params.page) {
    search.set('page', String(params.page))
  }
  if (params.limit) {
    search.set('limit', String(params.limit))
  }
  if (params.search) {
    search.set('search', params.search)
  }
  if (params.specialtyId) {
    search.set('specialtyId', params.specialtyId)
  }
  if (params.hospitalId) {
    search.set('hospitalId', params.hospitalId)
  }
  if (params.isActive !== undefined) {
    search.set('isActive', String(params.isActive))
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

export const professionalsService = {
  list(params: ProfessionalsQuery = {}): Promise<ProfessionalsPage> {
    return apiRequest<ProfessionalsPage>(`/professionals${buildQuery(params)}`)
  },

  create(payload: CreateProfessionalPayload): Promise<Professional> {
    return apiRequest<Professional>('/professionals', {
      method: 'POST',
      body: payload,
    })
  },

  update(id: string, payload: UpdateProfessionalPayload): Promise<Professional> {
    return apiRequest<Professional>(`/professionals/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },
}
