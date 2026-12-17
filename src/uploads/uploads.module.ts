import { Module } from '@nestjs/common';
import { ImageProcessingService } from './image-processing.service.js';
import { ImageValidationService } from './image-validation.service.js';

@Module({
  providers: [ImageValidationService, ImageProcessingService],
  exports: [ImageValidationService, ImageProcessingService],
})
export class UploadsModule {}
