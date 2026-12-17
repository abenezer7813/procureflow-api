import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RequestsService } from '../requests/requests.service.js';
import { RequestStatus } from '../requests/entities/request.entity.js';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import { PurchaseOrder, PurchaseOrderStatus } from './entities/purchase-order.entity.js';

@Injectable()
export class PurchaseOrdersService {
  private readonly orders = new Map<string, PurchaseOrder>();

  constructor(private readonly requestsService: RequestsService) {}

  create(createdById: string, dto: CreatePurchaseOrderDto): PurchaseOrder {
    const request = this.requestsService.findById(dto.requestId);
    if (!request) throw new NotFoundException('Request not found');
    if (request.status !== RequestStatus.APPROVED) {
      throw new ConflictException('Only approved requests can be turned into a purchase order');
    }
    if (this.findByRequestId(dto.requestId)) {
      throw new ConflictException('A purchase order already exists for this request');
    }

    const order: PurchaseOrder = {
      id: randomUUID(),
      requestId: request.id,
      supplierId: request.supplierId,
      createdById,
      items: request.items.map((i) => ({ ...i })),
      totalAmount: request.totalAmount,
      status: PurchaseOrderStatus.ISSUED,
      createdAt: new Date(),
    };
    this.orders.set(order.id, order);
    return order;
  }

  findAll(): PurchaseOrder[] {
    return [...this.orders.values()];
  }

  findOne(id: string): PurchaseOrder {
    const order = this.orders.get(id);
    if (!order) throw new NotFoundException('Purchase order not found');
    return order;
  }

  findByRequestId(requestId: string): PurchaseOrder | undefined {
    return [...this.orders.values()].find((o) => o.requestId === requestId);
  }
}
