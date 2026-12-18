import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { AiService } from '../ai/ai.service.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { RejectRequestDto } from './dto/reject-request.dto.js';
import { UpdateRequestDto } from './dto/update-request.dto.js';
import { RequestsService } from './requests.service.js';

@Controller('requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    private readonly aiService: AiService,
  ) {}

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateRequestDto) {
    return this.requestsService.create(user.sub, dto);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.requestsService.findAllFor(user);
  }

  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.findOneFor(id, user);
  }

  @Patch(':id')
  update(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRequestDto) {
    return this.requestsService.update(id, user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    this.requestsService.remove(id, user.sub);
  }

  @Post(':id/submit')
  submit(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.submit(id, user.sub);
  }

  @Roles(Role.MANAGER, Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/analyze')
  async analyze(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    const request = this.requestsService.findForAnalysis(id, user);
    return this.aiService.analyzeRequest({
      id: request.id,
      title: request.title,
      status: request.status,
      totalAmount: request.totalAmount,
      supplierId: request.supplierId,
      items: request.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    });
  }

  @Roles(Role.MANAGER, Role.ADMIN)
  @Post(':id/approve')
  approve(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.approve(id, user.sub);
  }

  @Roles(Role.MANAGER, Role.ADMIN)
  @Post(':id/reject')
  reject(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectRequestDto) {
    return this.requestsService.reject(id, user.sub, dto.reason);
  }

  @Roles(Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/order')
  markOrdered(@Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.markOrdered(id);
  }

  @Roles(Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/receive')
  markReceived(@Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.markReceived(id);
  }
}