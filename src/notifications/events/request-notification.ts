import { Role } from '../../common/enums/role.enum.js';
import { RequestStatus } from '../../requests/entities/request.entity.js';

export const NOTIFICATION_EVENTS = {
  connected: 'notifications:connected',
  error: 'notifications:error',
  awaitingApproval: 'request:awaiting-approval',
  approved: 'request:approved',
} as const;

export const ROOMS = {
  manager: 'role:manager',
  admin: 'role:admin',
  role: (role: Role) => `role:${role}`,
  user: (userId: string) => `user:${userId}`,
} as const;

export interface RequestNotificationPayload {
  id: string;
  title: string;
  status: RequestStatus;
  totalAmount: number;
  supplierId?: string;
  updatedAt: Date;
  decidedById?: string;
}
