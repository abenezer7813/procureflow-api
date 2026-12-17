import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import sharp from 'sharp';

@Injectable()
export class ImageProcessingService {
  async toWebp(buffer: Buffer): Promise<Buffer> {
    try {
      return await sharp(buffer)
        .resize(256, 256, { fit: 'cover' })
        .webp({ quality: 80 })
        .toBuffer();
    } catch {
      throw new UnprocessableEntityException('Invalid or corrupted image');
    }
  }
}
