import { Injectable } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway.js';
import { RequestNotificationPayload } from './events/request-notification.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly gateway: NotificationsGateway) {}

  requestAwaitingApproval(payload: RequestNotificationPayload) {
    this.gateway.notifyAwaitingApproval(payload);
  }

  requestApproved(requesterId: string, payload: RequestNotificationPayload) {
    this.gateway.notifyApproved(requesterId, payload);
  }
}
