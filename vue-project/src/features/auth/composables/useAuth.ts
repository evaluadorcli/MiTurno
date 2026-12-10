import { computed, ref } from 'vue'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/token-storage'
import { authService } from '../services/auth.service'
import type {
  AuthenticatedUser,
  LoginResult,
  RegisterClinicPayload,
  RegisterPatientPayload,
} from '../types'

const user = ref<AuthenticatedUser | null>(null)
const token = ref<string | null>(getAccessToken())
const isAuthenticated = computed(() => Boolean(token.value && user.value))

let initialized = false

function clearSession(): void {
  token.value = null
  user.value = null
  clearAccessToken()
}

export function useAuth() {
  async function initialize(): Promise<void> {
    if (initialized) {
      return
    }
    initialized = true

    if (!token.value) {
      return
    }

    try {
      user.value = await authService.me()
    } catch {
      clearSession()
    }
  }

  function applySession(result: LoginResult): void {
    token.value = result.accessToken
    setAccessToken(result.accessToken)
    user.value = result.user
  }

  async function login(identifier: string, password: string): Promise<void> {
    applySession(await authService.login({ identifier, password }))
  }

  async function registerPatient(payload: RegisterPatientPayload): Promise<void> {
    applySession(await authService.registerPatient(payload))
  }

  async function registerClinic(payload: RegisterClinicPayload): Promise<void> {
    applySession(await authService.registerClinic(payload))
  }

  async function logout(): Promise<void> {
    try {
      if (token.value) {
        await authService.logout()
      }
    } finally {
      clearSession()
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    initialize,
    login,
    registerPatient,
    registerClinic,
    logout,
    clearSession,
  }
}
