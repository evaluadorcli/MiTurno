import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppointmentStatus } from '../../common/enums/appointment-status.enum';
import {
  NotificationChannel as NotificationChannelName,
  NotificationRecipientRole,
  NotificationStatus,
  NotificationType,
} from '../../common/enums/notification.enum';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotificationsQueryDto } from './dto/notifications-query.dto';
import { EmailChannel } from './providers/email.channel';
import {
  NotificationChannel,
  NotificationMessage,
} from './providers/notification-channel.interface';
import { WhatsappChannel } from './providers/whatsapp.channel';

export interface RescheduleNoticeInput {
  appointmentId: string;
  hospitalId: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
  };
  professional: {
    firstName: string;
    lastName: string;
  };
  startsAt: Date;
}

export type NotificationAudience = 'PATIENT' | 'STAFF' | 'BOTH';

export interface AppointmentNoticeInput {
  appointmentId: string;
  hospitalId: string;
  hospitalName?: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
  };
  professional: {
    firstName: string;
    lastName: string;
    email?: string | null;
  };
  startsAt: Date;
  previousStartsAt?: Date;
  status: AppointmentStatus;
  previousStatus?: AppointmentStatus;
  cancellationReason?: string | null;
  audience: NotificationAudience;
}

export interface NotificationSummary {
  created: number;
  sent: number;
  notSent: number;
}

const notificationSelect = {
  id: true,
  hospitalId: true,
  appointmentId: true,
  channel: true,
  recipient: true,
  recipientRole: true,
  type: true,
  subject: true,
  body: true,
  status: true,
  errorMessage: true,
  sentAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly channels: Map<string, NotificationChannel>;

  constructor(
    private readonly prisma: PrismaService,
    emailChannel: EmailChannel,
    whatsappChannel: WhatsappChannel,
  ) {
    this.channels = new Map<string, NotificationChannel>([
      [emailChannel.channel, emailChannel],
      [whatsappChannel.channel, whatsappChannel],
    ]);
  }

  async findAll(query: NotificationsQueryDto, actor: AuthenticatedUser) {
    const where: Prisma.NotificationWhereInput = {};

    const hospitalId = this.resolveHospitalId(actor, query.hospitalId);
    if (hospitalId) {
      where.hospitalId = hospitalId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.channel) {
      where.channel = query.channel;
    }
    if (query.type) {
      where.type = query.type;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        select: notificationSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async sendRescheduleNotice(input: RescheduleNoticeInput): Promise<{
    created: number;
    sent: number;
    notSent: number;
  }> {
    const patientName = `${input.patient.firstName} ${input.patient.lastName}`.trim();
    const professionalName = `${input.professional.firstName} ${input.professional.lastName}`.trim();
    const when = this.formatManagua(input.startsAt);

    const staff = await this.prisma.user.findMany({
      where: {
        hospitalId: input.hospitalId,
        isActive: true,
        email: { not: null },
        role: { name: { in: [RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST] } },
      },
      select: { email: true },
    });

    const notices: Array<{
      channel: NotificationChannelName;
      recipient: string;
      recipientRole: NotificationRecipientRole;
    }> = [];

    for (const member of staff) {
      if (member.email) {
        notices.push({
          channel: NotificationChannelName.EMAIL,
          recipient: member.email,
          recipientRole: NotificationRecipientRole.STAFF,
        });
      }
    }

    if (input.patient.email) {
      notices.push({
        channel: NotificationChannelName.EMAIL,
        recipient: input.patient.email,
        recipientRole: NotificationRecipientRole.PATIENT,
      });
    }

    if (input.patient.phone) {
      notices.push({
        channel: NotificationChannelName.WHATSAPP,
        recipient: input.patient.phone,
        recipientRole: NotificationRecipientRole.PATIENT,
      });
    }

    let sent = 0;
    let notSent = 0;

    await Promise.all(
      notices.map(async (notice) => {
        const created = await this.prisma.notification.create({
          data: {
            hospitalId: input.hospitalId,
            appointmentId: input.appointmentId,
            channel: notice.channel,
            recipient: notice.recipient,
            recipientRole: notice.recipientRole,
            type: NotificationType.RESCHEDULE_NOTICE,
            subject: 'Aviso de reagendamiento de cita',
            body:
              `El paciente ${patientName} notificó que reagendará su cita ` +
              `con ${professionalName} prevista para ${when}. ` +
              'La clínica se pondrá en contacto para coordinar la nueva fecha.',
            status: NotificationStatus.PENDING,
          },
          select: { id: true },
        });

        const status = await this.dispatch(created.id);
        if (status === NotificationStatus.SENT) {
          sent += 1;
        } else {
          notSent += 1;
        }
      }),
    );

    return { created: notices.length, sent, notSent };
  }

  async sendAppointmentUpdateNotice(
    input: AppointmentNoticeInput,
  ): Promise<NotificationSummary> {
    try {
      const notices = await this.resolveAppointmentRecipients(input);
      const message = this.buildAppointmentMessage(input);

      return await this.createAndDispatch(notices, {
        hospitalId: input.hospitalId,
        appointmentId: input.appointmentId,
        type: message.type,
        subject: message.subject,
        body: message.body,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Error desconocido';
      this.logger.error(
        `No se pudo registrar la notificación de la cita ${input.appointmentId}: ${detail}`,
      );
      return { created: 0, sent: 0, notSent: 0 };
    }
  }

  private async resolveAppointmentRecipients(
    input: AppointmentNoticeInput,
  ): Promise<
    Array<{
      channel: NotificationChannelName;
      recipient: string;
      recipientRole: NotificationRecipientRole;
    }>
  > {
    const notices: Array<{
      channel: NotificationChannelName;
      recipient: string;
      recipientRole: NotificationRecipientRole;
    }> = [];

    if (input.audience !== 'STAFF') {
      if (input.patient.email) {
        notices.push({
          channel: NotificationChannelName.EMAIL,
          recipient: input.patient.email,
          recipientRole: NotificationRecipientRole.PATIENT,
        });
      }
      if (input.patient.phone) {
        notices.push({
          channel: NotificationChannelName.WHATSAPP,
          recipient: input.patient.phone,
          recipientRole: NotificationRecipientRole.PATIENT,
        });
      }
    }

    if (input.audience !== 'PATIENT') {
      const staff = await this.prisma.user.findMany({
        where: {
          hospitalId: input.hospitalId,
          isActive: true,
          email: { not: null },
          role: {
            name: { in: [RoleName.INSTITUTION_ADMIN, RoleName.RECEPTIONIST] },
          },
        },
        select: { email: true },
      });

      for (const member of staff) {
        if (member.email) {
          notices.push({
            channel: NotificationChannelName.EMAIL,
            recipient: member.email,
            recipientRole: NotificationRecipientRole.STAFF,
          });
        }
      }

      if (input.professional.email) {
        notices.push({
          channel: NotificationChannelName.EMAIL,
          recipient: input.professional.email,
          recipientRole: NotificationRecipientRole.STAFF,
        });
      }
    }

    const unique = new Map<string, (typeof notices)[number]>();
    for (const notice of notices) {
      unique.set(`${notice.channel}:${notice.recipient}`, notice);
    }

    return [...unique.values()];
  }

  private buildAppointmentMessage(input: AppointmentNoticeInput): {
    type: NotificationType;
    subject: string;
    body: string;
  } {
    const patientName = `${input.patient.firstName} ${input.patient.lastName}`.trim();
    const professionalName = `${input.professional.firstName} ${input.professional.lastName}`.trim();
    const when = this.formatManagua(input.startsAt);
    const clinic = input.hospitalName ? ` en ${input.hospitalName}` : '';

    if (input.status === AppointmentStatus.CANCELLED) {
      return {
        type: NotificationType.APPOINTMENT_CANCELLED,
        subject: 'Cita cancelada',
        body:
          `La cita de ${patientName} con ${professionalName}${clinic} ` +
          `prevista para ${when} fue cancelada.` +
          (input.cancellationReason
            ? ` Motivo: ${input.cancellationReason}`
            : ''),
      };
    }

    if (
      input.previousStartsAt &&
      input.previousStartsAt.getTime() !== input.startsAt.getTime()
    ) {
      return {
        type: NotificationType.APPOINTMENT_RESCHEDULED,
        subject: 'Cita reprogramada',
        body:
          `La cita de ${patientName} con ${professionalName}${clinic} ` +
          `fue reprogramada para ${when}. ` +
          `Antes estaba prevista para ${this.formatManagua(input.previousStartsAt)}.`,
      };
    }

    const statusCopy: Partial<Record<AppointmentStatus, { subject: string; body: string }>> = {
      [AppointmentStatus.CONFIRMED]: {
        subject: 'Llegada registrada',
        body: `Registramos la llegada de ${patientName} para su cita con ${professionalName}${clinic} del ${when}.`,
      },
      [AppointmentStatus.IN_PROGRESS]: {
        subject: 'Consulta iniciada',
        body: `La consulta de ${patientName} con ${professionalName}${clinic} ya está en curso.`,
      },
      [AppointmentStatus.COMPLETED]: {
        subject: 'Consulta finalizada',
        body: `La consulta de ${patientName} con ${professionalName}${clinic} finalizó correctamente.`,
      },
      [AppointmentStatus.NO_SHOW]: {
        subject: 'Cita marcada como no asistida',
        body: `La cita de ${patientName} con ${professionalName}${clinic} del ${when} fue marcada como no asistida.`,
      },
    };

    const copy = statusCopy[input.status];

    return {
      type: NotificationType.APPOINTMENT_STATUS_CHANGED,
      subject: copy?.subject ?? 'Actualización de cita',
      body:
        copy?.body ??
        `La cita de ${patientName} con ${professionalName}${clinic} cambió de estado a ${input.status}.`,
    };
  }

  private async createAndDispatch(
    notices: Array<{
      channel: NotificationChannelName;
      recipient: string;
      recipientRole: NotificationRecipientRole;
    }>,
    data: {
      hospitalId: string;
      appointmentId: string;
      type: NotificationType;
      subject: string;
      body: string;
    },
  ): Promise<NotificationSummary> {
    let sent = 0;
    let notSent = 0;

    await Promise.all(
      notices.map(async (notice) => {
        const created = await this.prisma.notification.create({
          data: {
            ...data,
            channel: notice.channel,
            recipient: notice.recipient,
            recipientRole: notice.recipientRole,
            status: NotificationStatus.PENDING,
          },
          select: { id: true },
        });

        const status = await this.dispatch(created.id);
        if (status === NotificationStatus.SENT) {
          sent += 1;
        } else {
          notSent += 1;
        }
      }),
    );

    return { created: notices.length, sent, notSent };
  }

  private async dispatch(id: string): Promise<NotificationStatus> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      select: { id: true, channel: true, recipient: true, subject: true, body: true },
    });

    if (!notification) {
      return NotificationStatus.FAILED;
    }

    const channel = this.channels.get(notification.channel);

    if (!channel || !channel.isConfigured()) {
      await this.prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.SKIPPED,
          errorMessage: 'El canal no está configurado en el servidor',
        },
      });
      return NotificationStatus.SKIPPED;
    }

    const message: NotificationMessage = {
      recipient: notification.recipient,
      subject: notification.subject ?? undefined,
      body: notification.body,
    };

    try {
      await channel.send(message);
      await this.prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.SENT,
          sentAt: new Date(),
          errorMessage: null,
        },
      });
      return NotificationStatus.SENT;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      this.logger.warn(`No se pudo enviar la notificación ${id}: ${errorMessage}`);
      await this.prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.FAILED,
          errorMessage: errorMessage.slice(0, 500),
        },
      });
      return NotificationStatus.FAILED;
    }
  }

  private resolveHospitalId(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): string | undefined {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return requestedHospitalId;
    }

    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario no tiene institución asignada',
      });
    }

    if (requestedHospitalId && requestedHospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede consultar notificaciones de otra institución',
      });
    }

    return actor.hospitalId;
  }

  private formatManagua(value: Date): string {
    return new Intl.DateTimeFormat('es-NI', {
      timeZone: 'America/Managua',
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(value);
  }
}
