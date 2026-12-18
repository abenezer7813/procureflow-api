import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import { vi } from 'vitest';
import { Role } from '../common/enums/role.enum.js';
import { RequestStatus } from '../requests/entities/request.entity.js';
import { NOTIFICATION_EVENTS, RequestNotificationPayload } from './events/request-notification.js';
import { NotificationsGateway } from './notifications.gateway.js';

const payload: RequestNotificationPayload = {
  id: 'request-1',
  title: 'Laptops',
  status: RequestStatus.SUBMITTED,
  totalAmount: 2550,
  updatedAt: new Date(),
};

function createGateway(verifyAsync = vi.fn()) {
  const jwt = { verifyAsync } as unknown as JwtService;
  const config = { get: vi.fn().mockReturnValue(undefined) } as unknown as ConfigService;
  return new NotificationsGateway(jwt, config);
}

function mockServer() {
  const emit = vi.fn();
  const to = vi.fn().mockImplementation(() => ({ to, emit }));
  return { to, emit } as unknown as Server;
}

describe('NotificationsGateway', () => {
  it('emits awaiting-approval to manager and admin rooms', () => {
    const gateway = createGateway();
    const server = mockServer();
    gateway.server = server;

    gateway.notifyAwaitingApproval(payload);

    expect(server.to).toHaveBeenCalledWith('role:manager');
    expect(server.to).toHaveBeenCalledWith('role:admin');
    expect(server.emit).toHaveBeenCalledWith(NOTIFICATION_EVENTS.awaitingApproval, payload);
  });

  it('emits approved only to the requester room', () => {
    const gateway = createGateway();
    const server = mockServer();
    gateway.server = server;

    gateway.notifyApproved('user-1', payload);

    expect(server.to).toHaveBeenCalledTimes(1);
    expect(server.to).toHaveBeenCalledWith('user:user-1');
    expect(server.emit).toHaveBeenCalledWith(NOTIFICATION_EVENTS.approved, payload);
  });

  it('joins role and user rooms after verifying the handshake token', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: 'user-1', email: 'e@test.com', role: Role.MANAGER });
    const gateway = createGateway(verifyAsync);
    const client = {
      id: 'socket-1',
      handshake: { auth: { token: 'jwt-123' } },
      data: {},
      join: vi.fn(),
      emit: vi.fn(),
      disconnect: vi.fn(),
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(verifyAsync).toHaveBeenCalledWith('jwt-123');
    expect(client.join).toHaveBeenCalledWith('role:manager');
    expect(client.join).toHaveBeenCalledWith('user:user-1');
    expect(client.emit).toHaveBeenCalledWith(NOTIFICATION_EVENTS.connected, {
      userId: 'user-1',
      role: Role.MANAGER,
    });
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects sockets with invalid tokens', async () => {
    const verifyAsync = vi.fn().mockRejectedValue(new Error('bad token'));
    const gateway = createGateway(verifyAsync);
    const client = {
      id: 'socket-2',
      handshake: { auth: { token: 'bad' } },
      data: {},
      join: vi.fn(),
      emit: vi.fn(),
      disconnect: vi.fn(),
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(client.emit).toHaveBeenCalledWith(NOTIFICATION_EVENTS.error, { message: 'Unauthorized' });
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(client.join).not.toHaveBeenCalled();
  });
});
