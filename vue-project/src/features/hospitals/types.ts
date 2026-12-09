export interface Hospital {
  id: string
  name: string
  code: string
  address: string
  phone: string | null
  email: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface UpdateHospitalPayload {
  name?: string
  code?: string
  address?: string
  phone?: string
  email?: string
  isActive?: boolean
}
