import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel, NotificationMessage } from './notification-channel.interface';

@Injectable()
export class WhatsappChannel implements NotificationChannel {
  readonly channel = 'WHATSAPP';
  private readonly logger = new Logger(WhatsappChannel.name);

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(
      this.config.get<string>('WHATSAPP_API_URL') &&
        this.config.get<string>('WHATSAPP_TOKEN'),
    );
  }

  async send(message: NotificationMessage): Promise<void> {
    const url = this.config.get<string>('WHATSAPP_API_URL');
    const token = this.config.get<string>('WHATSAPP_TOKEN');

    if (!url || !token) {
      throw new Error('El canal de WhatsApp no está configurado');
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: message.recipient,
        type: 'text',
        text: { body: message.body },
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      this.logger.warn(`WhatsApp respondió ${response.status}: ${detail}`);
      throw new Error(`El proveedor de WhatsApp respondió ${response.status}`);
    }
  }
}
