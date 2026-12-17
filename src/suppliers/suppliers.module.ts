import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module.js';
import { SuppliersController } from './suppliers.controller.js';
import { SuppliersService } from './suppliers.service.js';
import { SupplierLogoService } from './supplier-logo.service.js';

@Module({
  imports: [UploadsModule],
  controllers: [SuppliersController],
  providers: [SuppliersService, SupplierLogoService],
  exports: [SuppliersService],
})
export class SuppliersModule {}