import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AppointmentsAvailabilityController } from './appointments-availability.controller';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { MyAppointmentsController } from './my-appointments.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [
    MyAppointmentsController,
    AppointmentsAvailabilityController,
    AppointmentsController,
  ],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
