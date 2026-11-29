import { apiRequest } from '@/services/http'
import type { AuthenticatedUser, LoginPayload, LoginResult } from '../types'

export const authService = {
  login(payload: LoginPayload): Promise<LoginResult> {
    return apiRequest<LoginResult>('/auth/login', { method: 'POST', body: payload })
  },

  me(): Promise<AuthenticatedUser> {
    return apiRequest<AuthenticatedUser>('/auth/me')
  },

  logout(): Promise<null> {
    return apiRequest<null>('/auth/logout', { method: 'POST' })
  },
}
