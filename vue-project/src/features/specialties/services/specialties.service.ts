import { apiRequest } from '@/services/http'
import type { Specialty } from '../types'

export const specialtiesService = {
  list(params: { isActive?: boolean } = {}): Promise<Specialty[]> {
    const search = new URLSearchParams()
    if (params.isActive !== undefined) {
      search.set('isActive', String(params.isActive))
    }
    const query = search.toString()
    return apiRequest<Specialty[]>(`/specialties${query ? `?${query}` : ''}`)
  },
}
