import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { AiService } from '../ai/ai.service.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { RejectRequestDto } from './dto/reject-request.dto.js';
import { UpdateRequestDto } from './dto/update-request.dto.js';
import { RequestsService } from './requests.service.js';

@ApiTags('requests')
@ApiBearerAuth('bearer')
@Controller('requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    private readonly aiService: AiService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft purchase request' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateRequestDto) {
    return this.requestsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List requests (employees see own; others see all)' })
  findAll(@CurrentUser() user: JwtPayload) {
    return this.requestsService.findAllFor(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a request by id (ownership enforced for employees)' })
  findOne(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.findOneFor(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update own draft request' })
  update(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRequestDto) {
    return this.requestsService.update(id, user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete own draft request' })
  remove(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    this.requestsService.remove(id, user.sub);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Submit own draft request for approval' })
  submit(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.submit(id, user.sub);
  }

  @Roles(Role.MANAGER, Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/analyze')
  @ApiOperation({ summary: 'Analyze request risk with AI/fallback (manager/procurement/admin)' })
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
  @ApiOperation({ summary: 'Approve a submitted request (manager/admin)' })
  approve(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.approve(id, user.sub);
  }

  @Roles(Role.MANAGER, Role.ADMIN)
  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject a submitted request with reason (manager/admin)' })
  reject(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectRequestDto) {
    return this.requestsService.reject(id, user.sub, dto.reason);
  }

  @Roles(Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/order')
  @ApiOperation({ summary: 'Mark approved request as ordered (procurement/admin)' })
  markOrdered(@Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.markOrdered(id);
  }

  @Roles(Role.PROCUREMENT_OFFICER, Role.ADMIN)
  @Post(':id/receive')
  @ApiOperation({ summary: 'Mark ordered request as received (procurement/admin)' })
  markReceived(@Param('id', ParseUUIDPipe) id: string) {
    return this.requestsService.markReceived(id);
  }
}