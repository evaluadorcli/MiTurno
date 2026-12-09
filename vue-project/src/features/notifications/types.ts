export type NotificationChannel = 'EMAIL' | 'WHATSAPP'
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED'

export interface NotificationRecord {
  id: string
  hospitalId: string
  appointmentId: string | null
  channel: NotificationChannel
  recipient: string
  recipientRole: string
  type: string
  subject: string | null
  body: string
  status: NotificationStatus
  errorMessage: string | null
  sentAt: string | null
  createdAt: string
}

export interface NotificationsPage {
  items: NotificationRecord[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  PENDING: 'Pendiente',
  SENT: 'Enviada',
  FAILED: 'Fallida',
  SKIPPED: 'Omitida',
}
