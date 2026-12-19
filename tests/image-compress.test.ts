import { describe, expect, it } from 'vitest';
import { compressImage, fitWithin, ImageCompressError } from '@/shared/lib/imageCompress';

describe('fitWithin', () => {
  it('уменьшает квадрат', () => {
    expect(fitWithin(2000, 2000, 1200)).toEqual({ width: 1200, height: 1200 });
  });

  it('уменьшает широкое изображение с сохранением пропорций', () => {
    expect(fitWithin(2400, 1200, 1200)).toEqual({ width: 1200, height: 600 });
  });

  it('уменьшает высокое изображение с сохранением пропорций', () => {
    expect(fitWithin(1200, 2400, 1200)).toEqual({ width: 600, height: 1200 });
  });

  it('не увеличивает маленькое изображение', () => {
    expect(fitWithin(800, 600, 1200)).toEqual({ width: 800, height: 600 });
  });

  it('возвращает нули для некорректных размеров', () => {
    expect(fitWithin(0, 600, 1200)).toEqual({ width: 0, height: 0 });
    expect(fitWithin(600, 600, 0)).toEqual({ width: 0, height: 0 });
  });
});

describe('compressImage', () => {
  it('отклоняет неподдерживаемый тип с кодом unsupported', async () => {
    const file = new File(['gif'], 'anim.gif', { type: 'image/gif' });
    await expect(compressImage(file)).rejects.toMatchObject({
      name: 'ImageCompressError',
      code: 'unsupported',
    });
    await expect(compressImage(file)).rejects.toBeInstanceOf(ImageCompressError);
  });
});
