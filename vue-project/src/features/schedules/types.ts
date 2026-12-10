export type ScheduleDayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface Schedule {
  id: string
  professionalId: string
  hospitalId: string
  dayOfWeek: ScheduleDayOfWeek
  startTime: string
  endTime: string
  slotDurationMinutes: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  professional: {
    id: string
    firstName: string
    lastName: string
    specialty: {
      id: string
      name: string
    }
  }
  hospital: {
    id: string
    name: string
  }
}

export interface SchedulesPage {
  items: Schedule[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateSchedulePayload {
  professionalId: string
  hospitalId?: string
  dayOfWeek: ScheduleDayOfWeek
  startTime: string
  endTime: string
  slotDurationMinutes: number
  isActive?: boolean
}

export interface UpdateSchedulePayload {
  dayOfWeek?: ScheduleDayOfWeek
  startTime?: string
  endTime?: string
  slotDurationMinutes?: number
  isActive?: boolean
}

export const SCHEDULE_DAY_LABELS: Record<ScheduleDayOfWeek, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
}

export const SCHEDULE_DAYS: ScheduleDayOfWeek[] = [1, 2, 3, 4, 5, 6, 7]
