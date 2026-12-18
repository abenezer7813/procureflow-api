import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import { PurchaseOrdersService } from './purchase-orders.service.js';

@ApiTags('purchase-orders')
@ApiBearerAuth('bearer')
@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrdersService: PurchaseOrdersService) {}

  @Roles(Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a purchase order from an approved request (procurement/admin)' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreatePurchaseOrderDto) {
    return this.purchaseOrdersService.create(user.sub, dto);
  }

  @Roles(Role.MANAGER, Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Get()
  @ApiOperation({ summary: 'List purchase orders (manager/procurement/admin)' })
  findAll() {
    return this.purchaseOrdersService.findAll();
  }

  @Roles(Role.MANAGER, Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Get(':id')
  @ApiOperation({ summary: 'Get a purchase order by id (manager/procurement/admin)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.findOne(id);
  }
}
