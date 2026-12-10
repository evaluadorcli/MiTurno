import { apiRequest } from '@/services/http'
import type {
  CreatePatientPayload,
  Patient,
  PatientsPage,
  UpdatePatientPayload,
} from '../types'

export interface PatientsQuery {
  page?: number
  limit?: number
  search?: string
  isActive?: boolean
  scope?: 'all' | 'attended'
}

function buildQuery(params: PatientsQuery): string {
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
  if (params.isActive !== undefined) {
    search.set('isActive', String(params.isActive))
  }
  if (params.scope) {
    search.set('scope', params.scope)
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

export const patientsService = {
  getMine(): Promise<Patient[]> {
    return apiRequest<Patient[]>('/patients/me')
  },

  list(params: PatientsQuery = {}): Promise<PatientsPage> {
    return apiRequest<PatientsPage>(`/patients${buildQuery(params)}`)
  },

  get(id: string): Promise<Patient> {
    return apiRequest<Patient>(`/patients/${id}`)
  },

  create(payload: CreatePatientPayload): Promise<Patient> {
    return apiRequest<Patient>('/patients', {
      method: 'POST',
      body: payload,
    })
  },

  update(id: string, payload: UpdatePatientPayload): Promise<Patient> {
    return apiRequest<Patient>(`/patients/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },

  updateMine(id: string, payload: UpdatePatientPayload): Promise<Patient> {
    return apiRequest<Patient>(`/patients/me/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },

  deactivate(id: string): Promise<Patient> {
    return apiRequest<Patient>(`/patients/${id}`, { method: 'DELETE' })
  },

  remove(id: string): Promise<Patient> {
    return apiRequest<Patient>(`/patients/${id}/hard`, { method: 'DELETE' })
  },
}
