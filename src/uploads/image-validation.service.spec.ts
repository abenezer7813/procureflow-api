import { UnprocessableEntityException } from '@nestjs/common';
import { ImageValidationService } from './image-validation.service.js';
import { ImageProcessingService } from './image-processing.service.js';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('ImageValidationService', () => {
  const service = new ImageValidationService();

  it('accepts a supported image signature', () => {
    expect(service.validate(Buffer.concat([PNG_MAGIC, Buffer.from('more bytes')]))).toEqual({
      type: 'png',
      size: PNG_MAGIC.length + 'more bytes'.length,
    });
  });

  it('rejects empty files, oversized files, and wrong magic bytes', () => {
    expect(() => service.validate(Buffer.alloc(0))).toThrow(UnprocessableEntityException);
    expect(() => service.validate(Buffer.from('not an image'))).toThrow(UnprocessableEntityException);
    expect(() => service.validate(Buffer.alloc(2 * 1024 * 1024 + 1))).toThrow(UnprocessableEntityException);
  });
});

describe('ImageProcessingService', () => {
  it('rejects a file with valid magic bytes but corrupt image data', async () => {
    const service = new ImageProcessingService();
    await expect(service.toWebp(Buffer.concat([PNG_MAGIC, Buffer.from('corrupt')]))).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });
});
