import { apiRequest } from '@/services/http'
import type { Patient } from '../types'

export const patientsService = {
  getMine(): Promise<Patient[]> {
    return apiRequest<Patient[]>('/patients/me')
  },
}
