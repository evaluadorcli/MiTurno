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

export interface LoginResult {
  accessToken: string
  tokenType: string
  expiresIn: string
  user: AuthenticatedUser
}
