export interface Patient {
  id: string
  firstName: string
  middleName: string | null
  lastName: string
  secondLastName: string | null
  nationalId: string | null
  birthDate: string
  sex: string | null
  phone: string | null
  email: string | null
  address: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PatientsPage {
  items: Patient[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreatePatientPayload {
  firstName: string
  middleName?: string
  lastName: string
  secondLastName?: string
  nationalId?: string
  birthDate: string
  sex?: string
  phone?: string
  email?: string
  address?: string
}

export interface UpdatePatientPayload extends Partial<CreatePatientPayload> {
  isActive?: boolean
}

export function patientFullName(patient: Patient): string {
  return [patient.firstName, patient.middleName, patient.lastName, patient.secondLastName]
    .filter(Boolean)
    .join(' ')
}
