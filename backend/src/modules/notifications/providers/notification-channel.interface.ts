export interface NotificationMessage {
  recipient: string;
  subject?: string;
  body: string;
}

export interface NotificationChannel {
  readonly channel: string;
  isConfigured(): boolean;
  send(message: NotificationMessage): Promise<void>;
}
