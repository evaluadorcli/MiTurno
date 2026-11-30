import { apiRequest } from '@/services/http'
import type { CreatePatientPayload, Patient, PatientsPage } from '../types'

export interface PatientsQuery {
  page?: number
  limit?: number
  search?: string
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

  create(payload: CreatePatientPayload): Promise<Patient> {
    return apiRequest<Patient>('/patients', {
      method: 'POST',
      body: payload,
    })
  },
}
