export interface Professional {
  id: string
  firstName: string
  lastName: string
  licenseNumber: string
  isActive: boolean
  specialty: {
    id: string
    name: string
  }
  user: {
    id: string
    username: string
    email: string | null
    isActive: boolean
  }
}

export interface ProfessionalsPage {
  items: Professional[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateProfessionalPayload {
  username: string
  email?: string
  password: string
  firstName: string
  lastName: string
  licenseNumber: string
  specialtyId: string
  hospitalId?: string
  isActive?: boolean
}

export interface UpdateProfessionalPayload {
  firstName?: string
  lastName?: string
  licenseNumber?: string
  specialtyId?: string
  isActive?: boolean
}

export function professionalFullName(professional: Professional): string {
  return `${professional.firstName} ${professional.lastName}`.trim()
}
