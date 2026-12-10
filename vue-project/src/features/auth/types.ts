export interface AuthenticatedUser {
  id: string
  username: string
  email: string | null
  role: string
  hospitalId: string | null
  hospital: {
    id: string
    name: string
  } | null
  lastLoginAt?: string | null
}

export interface LoginPayload {
  identifier: string
  password: string
}

export interface RegisterPatientPayload {
  username?: string
  email?: string
  password: string
  firstName: string
  middleName?: string
  lastName: string
  secondLastName?: string
  nationalId?: string
  birthDate: string
  sex?: string
  phone?: string
  address?: string
}

export interface RegisterClinicPayload {
  name: string
  code?: string
  address: string
  phone?: string
  email?: string
  adminUsername?: string
  adminEmail?: string
  password: string
}

export interface LoginResult {
  accessToken: string
  tokenType: string
  expiresIn: string
  user: AuthenticatedUser
}
