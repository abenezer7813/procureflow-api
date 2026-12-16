import { Injectable } from '@nestjs/common';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import sharp from 'sharp';

const UPLOAD_DIR = join(process.cwd(), 'uploads', 'suppliers');

@Injectable()
export class SupplierLogoService {
  async process(supplierId: string, buffer: Buffer): Promise<string> {
    await mkdir(UPLOAD_DIR, { recursive: true });

    const processed = await sharp(buffer)
      .resize(256, 256, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer();

    const filename = `${supplierId}.webp`;
    await writeFile(join(UPLOAD_DIR, filename), processed);

    return `/uploads/suppliers/${filename}`;
  }
}