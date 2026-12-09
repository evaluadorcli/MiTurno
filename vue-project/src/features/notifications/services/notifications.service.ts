import { apiRequest } from '@/services/http'
import type { NotificationsPage } from '../types'

export const notificationsService = {
  list(params: { limit?: number } = {}): Promise<NotificationsPage> {
    const search = new URLSearchParams()
    if (params.limit) {
      search.set('limit', String(params.limit))
    }
    const query = search.toString()
    return apiRequest<NotificationsPage>(`/notifications${query ? `?${query}` : ''}`)
  },
}
