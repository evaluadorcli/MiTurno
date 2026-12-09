import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import { NotificationChannel, NotificationMessage } from './notification-channel.interface';

@Injectable()
export class EmailChannel implements NotificationChannel {
  readonly channel = 'EMAIL';
  private readonly logger = new Logger(EmailChannel.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(
      this.config.get<string>('SMTP_HOST') &&
        this.config.get<string>('SMTP_FROM'),
    );
  }

  async send(message: NotificationMessage): Promise<void> {
    const transporter = this.getTransporter();

    await transporter.sendMail({
      from: this.config.get<string>('SMTP_FROM'),
      to: message.recipient,
      subject: message.subject ?? 'MiTurno',
      text: message.body,
    });
  }

  private getTransporter(): Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('SMTP_HOST'),
      port,
      secure: this.config.get<string>('SMTP_SECURE') === 'true' || port === 465,
      auth: user && pass ? { user, pass } : undefined,
    });

    this.logger.log('Canal de correo SMTP configurado');
    return this.transporter;
  }
}
