import { computed, ref } from 'vue'
import { ApiError } from '@/services/http'
import { appointmentsService } from '../services/appointments.service'
import type {
  Appointment,
  AppointmentScope,
  CreateMyAppointmentPayload,
} from '../types'
import { ACTIVE_STATUSES } from '../types'

const items = ref<Appointment[]>([])
const loading = ref(false)
const loaded = ref(false)
const error = ref('')

function errorMessage(exception: unknown): string {
  if (exception instanceof ApiError) {
    return exception.message
  }
  return 'No se pudieron cargar las citas'
}

function isUpcoming(appointment: Appointment): boolean {
  return (
    ACTIVE_STATUSES.includes(appointment.status) &&
    new Date(appointment.endsAt).getTime() >= Date.now()
  )
}

export function useMyAppointments() {
  async function fetchAppointments(scope: AppointmentScope = 'all'): Promise<void> {
    loading.value = true
    error.value = ''

    try {
      const page = await appointmentsService.listMine({ scope, limit: 100 })
      items.value = page.items
      loaded.value = true
    } catch (exception) {
      error.value = errorMessage(exception)
    } finally {
      loading.value = false
    }
  }

  async function ensureLoaded(): Promise<void> {
    if (!loaded.value && !loading.value) {
      await fetchAppointments()
    }
  }

  function replace(appointment: Appointment): void {
    const index = items.value.findIndex((item) => item.id === appointment.id)
    if (index >= 0) {
      items.value[index] = appointment
    } else {
      items.value = [appointment, ...items.value]
    }
  }

  async function loadOne(id: string): Promise<Appointment> {
    const appointment = await appointmentsService.getMine(id)
    replace(appointment)
    return appointment
  }

  async function create(payload: CreateMyAppointmentPayload): Promise<Appointment> {
    const created = await appointmentsService.createMine(payload)
    if (loaded.value) {
      replace(created)
    }
    return created
  }

  async function cancel(id: string, cancellationReason?: string): Promise<Appointment> {
    const updated = await appointmentsService.cancel(id, cancellationReason)
    replace(updated)
    return updated
  }

  async function reschedule(
    id: string,
    startsAt: string,
    endsAt: string,
  ): Promise<Appointment> {
    const updated = await appointmentsService.reschedule(id, startsAt, endsAt)
    replace(updated)
    return updated
  }

  async function notifyReschedule(id: string): Promise<Appointment> {
    const updated = await appointmentsService.notifyReschedule(id)
    replace(updated)
    return updated
  }

  function reset(): void {
    items.value = []
    loaded.value = false
    error.value = ''
  }

  const upcoming = computed(() =>
    items.value
      .filter(isUpcoming)
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
  )

  const past = computed(() =>
    items.value
      .filter((appointment) => !isUpcoming(appointment))
      .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()),
  )

  return {
    items,
    loading,
    loaded,
    error,
    upcoming,
    past,
    fetchAppointments,
    ensureLoaded,
    loadOne,
    create,
    cancel,
    reschedule,
    notifyReschedule,
    reset,
  }
}
