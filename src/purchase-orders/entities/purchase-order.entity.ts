export enum PurchaseOrderStatus {
  ISSUED = 'issued',
  CANCELLED = 'cancelled',
}

export interface PurchaseOrderLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  requestId: string;
  supplierId?: string;
  createdById: string;
  items: PurchaseOrderLineItem[];
  totalAmount: number;
  status: PurchaseOrderStatus;
  createdAt: Date;
}
