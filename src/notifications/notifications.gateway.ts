import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { NOTIFICATION_EVENTS, RequestNotificationPayload, ROOMS } from './events/request-notification.js';
import { extractSocketToken } from './socket-token.js';

@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class NotificationsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server?: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  afterInit(server: Server) {
    const allowedOrigin = this.config.get<string>('CORS_ORIGIN');
    if (!allowedOrigin) return;

    server.use((socket, next) => {
      const origin = socket.handshake.headers.origin;
      if (!origin || origin === allowedOrigin) return next();
      next(new Error('Origin not allowed'));
    });
  }

  async handleConnection(client: Socket) {
    try {
      const token = extractSocketToken(client.handshake);
      if (!token) throw new Error('Missing token');

      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      client.data.user = payload;

      await client.join(ROOMS.role(payload.role));
      await client.join(ROOMS.user(payload.sub));

      client.emit(NOTIFICATION_EVENTS.connected, { userId: payload.sub, role: payload.role });
      this.logger.debug(`Socket connected: ${client.id} (${payload.role})`);
    } catch {
      client.emit(NOTIFICATION_EVENTS.error, { message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  notifyAwaitingApproval(payload: RequestNotificationPayload) {
    if (!this.server) return;
    this.server.to(ROOMS.manager).to(ROOMS.admin).emit(NOTIFICATION_EVENTS.awaitingApproval, payload);
  }

  notifyApproved(requesterId: string, payload: RequestNotificationPayload) {
    if (!this.server) return;
    this.server.to(ROOMS.user(requesterId)).emit(NOTIFICATION_EVENTS.approved, payload);
  }
}
