import { Injectable } from '@nestjs/common';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { ImageProcessingService } from '../uploads/image-processing.service.js';
import { ImageValidationService } from '../uploads/image-validation.service.js';

const UPLOAD_DIR = join(process.cwd(), 'uploads', 'suppliers');

@Injectable()
export class SupplierLogoService {
  constructor(
    private readonly imageValidation: ImageValidationService,
    private readonly imageProcessing: ImageProcessingService,
  ) {}

  async process(supplierId: string, buffer: Buffer): Promise<string> {
    this.imageValidation.validate(buffer);
    const processed = await this.imageProcessing.toWebp(buffer);

    await mkdir(UPLOAD_DIR, { recursive: true });

    const filename = `${supplierId}.webp`;
    await writeFile(join(UPLOAD_DIR, filename), processed);

    return `/uploads/suppliers/${filename}`;
  }
}
