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
  createdAt: string
  updatedAt: string
}

export function patientFullName(patient: Patient): string {
  return [patient.firstName, patient.middleName, patient.lastName, patient.secondLastName]
    .filter(Boolean)
    .join(' ')
}
