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
}

export enum NotificationRecipientRole {
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

export const ACTIVE_NOTIFICATION_STATUSES: NotificationStatus[] = [
  NotificationStatus.PENDING,
  NotificationStatus.SENT,
];
