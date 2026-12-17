import { detectImageType } from './image-signature.js';

describe('detectImageType', () => {
  it('detects PNG by magic bytes', () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('rest')]);
    expect(detectImageType(png)).toBe('png');
  });

  it('detects JPEG by magic bytes', () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('rest')]);
    expect(detectImageType(jpeg)).toBe('jpeg');
  });

  it('detects WebP by RIFF/WEBP markers', () => {
    expect(detectImageType(Buffer.from('RIFF1234WEBP'))).toBe('webp');
  });

  it('rejects text renamed as .png', () => {
    expect(detectImageType(Buffer.from('this is not an image'))).toBeNull();
  });

  it('rejects truncated headers', () => {
    expect(detectImageType(Buffer.from('RIFF1234WEB'))).toBeNull();
    expect(detectImageType(Buffer.from([0xff, 0xd8]))).toBeNull();
  });
});
