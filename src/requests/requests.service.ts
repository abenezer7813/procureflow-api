import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Role } from '../common/enums/role.enum.js';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RequestNotificationPayload } from '../notifications/events/request-notification.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { UpdateRequestDto } from './dto/update-request.dto.js';
import { PurchaseRequest, RequestLineItem, RequestStatus } from './entities/request.entity.js';

@Injectable()
export class RequestsService {
  private readonly requests = new Map<string, PurchaseRequest>();

  constructor(private readonly notifications: NotificationsService) {}

  create(requesterId: string, dto: CreateRequestDto): PurchaseRequest {
    const now = new Date();
    const request: PurchaseRequest = {
      id: randomUUID(),
      requesterId,
      supplierId: dto.supplierId,
      title: dto.title,
      items: dto.items,
      totalAmount: this.computeTotal(dto.items),
      status: RequestStatus.DRAFT,
      createdAt: now,
      updatedAt: now,
    };
    this.requests.set(request.id, request);
    return request;
  }

  findAllFor(user: JwtPayload): PurchaseRequest[] {
    const all = [...this.requests.values()];
    return user.role === Role.EMPLOYEE ? all.filter((r) => r.requesterId === user.sub) : all;
  }

  findOneFor(id: string, user: JwtPayload): PurchaseRequest {
    const request = this.getOrThrow(id);
    if (user.role === Role.EMPLOYEE && request.requesterId !== user.sub) {
      throw new ForbiddenException('You can only view your own requests');
    }
    return request;
  }

  /** Internal use (e.g. purchase order creation). Returns undefined when missing. */
  findById(id: string): PurchaseRequest | undefined {
    return this.requests.get(id);
  }

  findForAnalysis(id: string, user: JwtPayload): PurchaseRequest {
    return this.findOneFor(id, user);
  }

  update(id: string, requesterId: string, dto: UpdateRequestDto): PurchaseRequest {
    const request = this.getOwnDraftOrThrow(id, requesterId);
    if (dto.title) request.title = dto.title;
    if (dto.supplierId !== undefined) request.supplierId = dto.supplierId;
    if (dto.items) {
      request.items = dto.items as RequestLineItem[];
      request.totalAmount = this.computeTotal(request.items);
    }
    request.updatedAt = new Date();
    return request;
  }

  remove(id: string, requesterId: string): void {
    this.getOwnDraftOrThrow(id, requesterId);
    this.requests.delete(id);
  }

  submit(id: string, requesterId: string): PurchaseRequest {
    const request = this.transitionOwnOrThrow(id, requesterId, RequestStatus.DRAFT, RequestStatus.SUBMITTED);
    this.notifications.requestAwaitingApproval(this.toNotificationPayload(request));
    return request;
  }

  approve(id: string, approverId: string): PurchaseRequest {
    const request = this.transitionOrThrow(id, RequestStatus.SUBMITTED, RequestStatus.APPROVED);
    request.decidedById = approverId;
    request.decidedAt = new Date();
    this.notifications.requestApproved(request.requesterId, this.toNotificationPayload(request));
    return request;
  }

  reject(id: string, approverId: string, reason: string): PurchaseRequest {
    const request = this.transitionOrThrow(id, RequestStatus.SUBMITTED, RequestStatus.REJECTED);
    request.decidedById = approverId;
    request.decidedAt = new Date();
    request.rejectionReason = reason;
    return request;
  }

  markOrdered(id: string): PurchaseRequest {
    return this.transitionOrThrow(id, RequestStatus.APPROVED, RequestStatus.ORDERED);
  }

  markReceived(id: string): PurchaseRequest {
    return this.transitionOrThrow(id, RequestStatus.ORDERED, RequestStatus.RECEIVED);
  }

  private transitionOwnOrThrow(id: string, requesterId: string, from: RequestStatus, to: RequestStatus): PurchaseRequest {
    const request = this.getOrThrow(id);
    if (request.requesterId !== requesterId) {
      throw new ForbiddenException('You can only modify your own requests');
    }
    return this.applyTransition(request, from, to);
  }

  private transitionOrThrow(id: string, from: RequestStatus, to: RequestStatus): PurchaseRequest {
    return this.applyTransition(this.getOrThrow(id), from, to);
  }

  private applyTransition(request: PurchaseRequest, from: RequestStatus, to: RequestStatus): PurchaseRequest {
    if (request.status !== from) {
      throw new ConflictException(
        `Cannot move request from "${request.status}" to "${to}" — it must currently be "${from}"`,
      );
    }
    request.status = to;
    request.updatedAt = new Date();
    return request;
  }

  private getOwnDraftOrThrow(id: string, requesterId: string): PurchaseRequest {
    const request = this.getOrThrow(id);
    if (request.requesterId !== requesterId) {
      throw new ForbiddenException('You can only modify your own requests');
    }
    if (request.status !== RequestStatus.DRAFT) {
      throw new ConflictException('Only draft requests can be edited, submitted, or deleted');
    }
    return request;
  }

  private getOrThrow(id: string): PurchaseRequest {
    const request = this.requests.get(id);
    if (!request) throw new NotFoundException('Request not found');
    return request;
  }

  private computeTotal(items: RequestLineItem[]): number {
    return Math.round(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0) * 100) / 100;
  }

  private toNotificationPayload(request: PurchaseRequest): RequestNotificationPayload {
    return {
      id: request.id,
      title: request.title,
      status: request.status,
      totalAmount: request.totalAmount,
      supplierId: request.supplierId,
      updatedAt: request.updatedAt,
      decidedById: request.decidedById,
    };
  }
}