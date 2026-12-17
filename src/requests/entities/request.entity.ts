export enum RequestStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ORDERED = 'ordered',
  RECEIVED = 'received',
}

export interface RequestLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseRequest {
  id: string;
  requesterId: string;
  supplierId?: string;
  title: string;
  items: RequestLineItem[];
  totalAmount: number;
  status: RequestStatus;
  rejectionReason?: string;
  decidedById?: string;
  decidedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}