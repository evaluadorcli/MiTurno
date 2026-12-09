export enum NotificationChannel {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
}

export enum NotificationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

export enum NotificationType {
  RESCHEDULE_NOTICE = 'RESCHEDULE_NOTICE',
  APPOINTMENT_RESCHEDULED = 'APPOINTMENT_RESCHEDULED',
  APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED',
  APPOINTMENT_STATUS_CHANGED = 'APPOINTMENT_STATUS_CHANGED',
}

export enum NotificationRecipientRole {
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

export const ACTIVE_NOTIFICATION_STATUSES: NotificationStatus[] = [
  NotificationStatus.PENDING,
  NotificationStatus.SENT,
];
