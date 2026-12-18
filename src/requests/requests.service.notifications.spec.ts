import { vi } from 'vitest';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RequestStatus } from './entities/request.entity.js';
import { RequestsService } from './requests.service.js';

describe('RequestsService notifications', () => {
  it('notifies approvers on submit and the requester on approval', () => {
    const notifications = {
      requestAwaitingApproval: vi.fn(),
      requestApproved: vi.fn(),
    } as unknown as NotificationsService;
    const service = new RequestsService(notifications);

    const request = service.create('user-1', {
      title: 'New monitors',
      items: [{ description: 'Monitor', quantity: 2, unitPrice: 150 }],
    });

    service.submit(request.id, 'user-1');
    expect(notifications.requestAwaitingApproval).toHaveBeenCalledWith(
      expect.objectContaining({ id: request.id, status: RequestStatus.SUBMITTED }),
    );

    service.approve(request.id, 'manager-1');
    expect(notifications.requestApproved).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        id: request.id,
        status: RequestStatus.APPROVED,
        decidedById: 'manager-1',
      }),
    );
  });
});
