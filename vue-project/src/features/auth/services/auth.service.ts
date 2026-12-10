import { apiRequest } from '@/services/http'
import type {
  AuthenticatedUser,
  LoginPayload,
  LoginResult,
  RegisterClinicPayload,
  RegisterPatientPayload,
} from '../types'

export const authService = {
  login(payload: LoginPayload): Promise<LoginResult> {
    return apiRequest<LoginResult>('/auth/login', { method: 'POST', body: payload })
  },

  registerPatient(payload: RegisterPatientPayload): Promise<LoginResult> {
    return apiRequest<LoginResult>('/auth/register/patient', {
      method: 'POST',
      body: payload,
    })
  },

  registerClinic(payload: RegisterClinicPayload): Promise<LoginResult> {
    return apiRequest<LoginResult>('/auth/register/clinic', {
      method: 'POST',
      body: payload,
    })
  },

  me(): Promise<AuthenticatedUser> {
    return apiRequest<AuthenticatedUser>('/auth/me')
  },

  logout(): Promise<null> {
    return apiRequest<null>('/auth/logout', { method: 'POST' })
  },
}
