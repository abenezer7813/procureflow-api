import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { detectImageType, ImageType } from './image-signature.js';

export const DEFAULT_MAX_IMAGE_SIZE = 2 * 1024 * 1024;

export interface ValidatedImage {
  type: ImageType;
  size: number;
}

@Injectable()
export class ImageValidationService {
  validate(buffer: Buffer, maxSizeBytes = DEFAULT_MAX_IMAGE_SIZE): ValidatedImage {
    if (!buffer || buffer.length === 0) {
      throw new UnprocessableEntityException('Uploaded file is empty');
    }
    if (buffer.length > maxSizeBytes) {
      throw new UnprocessableEntityException('Uploaded file is too large');
    }

    const type = detectImageType(buffer);
    if (!type) {
      throw new UnprocessableEntityException('Only JPEG, PNG, and WebP images are allowed');
    }
    return { type, size: buffer.length };
  }
}
