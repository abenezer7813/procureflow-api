import { Module } from '@nestjs/common';
import { SuppliersController } from './suppliers.controller.js';
import { SuppliersService } from './suppliers.service.js';
import { SupplierLogoService } from './supplier-logo.service.js';

@Module({
  controllers: [SuppliersController],
  providers: [SuppliersService, SupplierLogoService],
  exports: [SuppliersService],
})
export class SuppliersModule {}