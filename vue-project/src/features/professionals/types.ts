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

export function professionalFullName(professional: Professional): string {
  return `${professional.firstName} ${professional.lastName}`.trim()
}
