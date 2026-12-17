import { IsUUID } from 'class-validator';

export class CreatePurchaseOrderDto {
  @IsUUID()
  requestId: string;
}
