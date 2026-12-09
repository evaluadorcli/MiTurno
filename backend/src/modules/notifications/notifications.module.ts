import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { EmailChannel } from './providers/email.channel';
import { WhatsappChannel } from './providers/whatsapp.channel';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, EmailChannel, WhatsappChannel],
  exports: [NotificationsService],
})
export class NotificationsModule {}
